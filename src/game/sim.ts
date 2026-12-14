import { GRID, centerOf, isRoad, tilesOf, type BuildingDef, type Need, type Placed } from './catalog'

export const SEASONS = 10
export const NEEDS: Need[] = ['health', 'education', 'safety', 'fun', 'shopping', 'food', 'transit', 'green']

export const NEED_LABEL: Record<Need, string> = {
  health: 'Healthcare', education: 'Education', safety: 'Safety', fun: 'Fun',
  shopping: 'Shopping', food: 'Food', transit: 'Transit', green: 'Greenery',
}

export interface Stats {
  population: number
  housingCapacity: number
  demand: number
  jobs: number
  employment: number // 0..1
  coverage: Record<Need, number> // 0..1
  power: number // supply / demand capped 0..1
  water: number
  congestion: number // 0..1 (1 = gridlock)
  pollution: number // fraction of residents exposed
  noise: number
  unconnected: number // count of buildings without road
  totalBuildings: number
  roads: number
  upkeep: number
  variety: number // 0..1
}

/** Housing demand grows every season so later years are harder. */
export const demandFor = (season: number) => Math.round(450 * Math.pow(1.27, season - 1))

type Resolved = { p: Placed; def: BuildingDef }

const isRoadLike = isRoad
const ROAD_CAP: Record<string, number> = { road: 22, bridge: 22, avenue: 45, highway: 90 }

export function occupancy(items: Resolved[]): Map<string, Resolved> {
  const m = new Map<string, Resolved>()
  for (const r of items) for (const [x, z] of tilesOf(r.p, r.def)) m.set(`${x},${z}`, r)
  return m
}

export function isConnected(r: Resolved, occ: Map<string, Resolved>): boolean {
  if (isRoadLike(r.def.id) || r.def.id === 'tree') return true
  for (const [x, z] of tilesOf(r.p, r.def)) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = occ.get(`${x + dx},${z + dz}`)
      if (n && isRoadLike(n.def.id)) return true
    }
  }
  return false
}

export function computeStats(items: Resolved[], season: number): Stats {
  const occ = occupancy(items)
  const live = items.filter((r) => isConnected(r, occ))
  const unconnected = items.length - live.length

  const homes = live.filter((r) => r.def.residents)
  const housingCapacity = homes.reduce((s, r) => s + (r.def.residents ?? 0), 0)
  const demand = demandFor(season)
  const population = Math.min(housingCapacity, demand)
  const fill = housingCapacity ? population / housingCapacity : 0

  const jobs = live.reduce((s, r) => s + (r.def.jobs ?? 0), 0)
  const workforce = population * 0.55
  const employment = workforce ? Math.min(1, jobs / workforce) : 0

  const dist = (a: Resolved, b: Resolved) => {
    const [ax, az] = centerOf(a.p, a.def)
    const [bx, bz] = centerOf(b.p, b.def)
    return Math.max(Math.abs(ax - bx), Math.abs(az - bz))
  }

  const coverage = {} as Record<Need, number>
  for (const need of NEEDS) {
    const providers = live.filter((r) => r.def.services?.[need])
    if (!population) { coverage[need] = 0; continue }
    let inRange = 0
    let capacity = 0
    for (const pr of providers) capacity += pr.def.services![need]!
    for (const h of homes) {
      if (providers.some((pr) => dist(pr, h) <= (pr.def.radius ?? 0) + Math.max(h.def.size[0], h.def.size[1]) / 2)) inRange += (h.def.residents ?? 0) * fill
    }
    coverage[need] = Math.min(1, Math.min(inRange, capacity) / population)
  }

  const powerSupply = live.reduce((s, r) => s + (r.def.power ?? 0), 0)
  const waterSupply = live.reduce((s, r) => s + (r.def.water ?? 0), 0)
  const utilDemand = population + jobs * 0.4
  const power = utilDemand ? Math.min(1, powerSupply / utilDemand) : 1
  const water = utilDemand ? Math.min(1, waterSupply / utilDemand) : 1

  const roads = items.filter((r) => isRoadLike(r.def.id)).length
  const cars = population * (1 - coverage.transit * 0.65) + jobs * 0.15
  const roadCap = items.reduce((a, r) => a + (ROAD_CAP[r.def.id] ?? 0), 0) + 1
  const congestion = Math.min(1, Math.max(0, (cars / roadCap - 0.6) / 1.4))

  const exposure = (key: 'pollution' | 'noise') => {
    if (!population) return 0
    const src = live.filter((r) => r.def[key])
    let exposed = 0
    for (const h of homes) if (src.some((s) => dist(s, h) <= s.def[key]! + 1)) exposed += (h.def.residents ?? 0) * fill
    return exposed / population
  }

  const kinds = new Set(items.map((r) => r.def.category === 'custom' ? r.def.id : r.def.id))
  for (const k of ['road', 'avenue', 'highway', 'bridge', 'tree']) kinds.delete(k)

  return {
    population: Math.round(population), housingCapacity, demand, jobs, employment, coverage, power, water,
    congestion, pollution: exposure('pollution'), noise: exposure('noise'), unconnected,
    totalBuildings: items.length - roads, roads,
    upkeep: items.reduce((s, r) => s + r.def.upkeep, 0),
    variety: Math.min(1, kinds.size / 14),
  }
}

const W: Record<Need, number> = { health: 0.15, education: 0.12, safety: 0.1, fun: 0.09, shopping: 0.07, food: 0.08, transit: 0.1, green: 0.07 }

export function computeMorale(s: Stats): number {
  if (!s.population) return 0
  let score = 0
  for (const n of NEEDS) score += W[n] * s.coverage[n]
  score += 0.11 * s.employment + 0.055 * s.power + 0.055 * s.water // weights sum to 1
  const housing = Math.min(1, s.housingCapacity / s.demand)
  let m = score * 100
  m -= s.congestion * 18
  m -= s.pollution * 20
  m -= s.noise * 8
  m -= (1 - housing) * 15
  // neglected needs hurt more than the weighted average suggests
  for (const n of NEEDS) if (s.coverage[n] < 0.6) m -= (0.6 - s.coverage[n]) * 22
  return clamp(Math.round(m), 0, 100)
}

/** Designer rating blends happiness with planning quality. */
export function computeRating(s: Stats, morale: number, budget: number): number {
  if (!s.population) return 0
  const housing = Math.min(1, s.housingCapacity / s.demand)
  const connected = s.totalBuildings ? 1 - s.unconnected / (s.totalBuildings + s.roads) : 0
  const finance = budget >= 0 ? 1 : Math.max(0, 1 + budget / 1000)
  const planning = 0.35 * housing + 0.25 * connected + 0.2 * s.variety + 0.2 * finance
  return clamp(Math.round(morale * 0.75 + planning * 25), 0, 100)
}

export function seasonIncome(s: Stats, morale: number): number {
  const filledJobs = Math.min(s.jobs, s.population * 0.55)
  return Math.round(s.population * 0.9 * (0.6 + morale / 200) + filledJobs * 0.7 - s.upkeep)
}

export function finalScore(ratings: number[]): number {
  if (!ratings.length) return 0
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length
  return clamp(Math.round(avg * 0.6 + ratings[ratings.length - 1] * 0.4), 1, 100)
}

export function gradeTitle(score: number): string {
  if (score >= 90) return 'Visionary Nation-Builder'
  if (score >= 78) return 'Master Urban Planner'
  if (score >= 65) return 'People’s Architect'
  if (score >= 50) return 'Promising Planner'
  if (score >= 35) return 'Junior Town Designer'
  return 'Back to the Drawing Board'
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const inGrid = (x: number, z: number) => x >= 0 && z >= 0 && x < GRID && z < GRID
