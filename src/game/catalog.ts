export type Category = 'housing' | 'civic' | 'commerce' | 'transport' | 'leisure' | 'utility' | 'custom'
export type Need = 'health' | 'education' | 'safety' | 'fun' | 'shopping' | 'food' | 'transit' | 'green'

export interface BuildingDef {
  id: string
  name: string
  category: Category
  size: [number, number] // tiles, unrotated [w, d]
  cost: number // $k
  upkeep: number // $k per season
  residents?: number
  jobs?: number
  services?: Partial<Record<Need, number>> // capacity of people served
  radius?: number // service radius in tiles
  power?: number // supply
  water?: number
  pollution?: number // radius of pollution
  noise?: number
  walkable?: boolean
  icon: string
  desc: string
}

export const GRID = 40
export const ROADS = new Set(['road', 'avenue', 'highway', 'bridge'])
export const isRoad = (id: string) => ROADS.has(id)

export const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'housing', label: 'Homes', icon: '🏠' },
  { id: 'civic', label: 'Civic', icon: '🏛️' },
  { id: 'commerce', label: 'Shops & Work', icon: '🛍️' },
  { id: 'transport', label: 'Transport', icon: '🚌' },
  { id: 'leisure', label: 'Leisure', icon: '⚽' },
  { id: 'utility', label: 'Utilities', icon: '⚡' },
  { id: 'custom', label: 'My Designs', icon: '✏️' },
]

const defs: BuildingDef[] = [
  // Housing
  { id: 'hdb', name: 'HDB Block', category: 'housing', size: [2, 2], cost: 120, upkeep: 6, residents: 240, icon: '🏢', desc: 'Affordable high-rise public flats with a breezy void deck.' },
  { id: 'condo', name: 'Condominium', category: 'housing', size: [2, 2], cost: 190, upkeep: 8, residents: 150, jobs: 6, services: { fun: 80 }, radius: 1, icon: '🌇', desc: 'Glass tower with a rooftop garden and a private pool.' },
  { id: 'terrace', name: 'Terrace Houses', category: 'housing', size: [2, 1], cost: 45, upkeep: 2, residents: 30, icon: '🏘️', desc: 'A cheerful row of three family homes.' },
  { id: 'landed', name: 'Bungalow', category: 'housing', size: [1, 1], cost: 30, upkeep: 1, residents: 8, services: { green: 10 }, radius: 1, icon: '🏡', desc: 'Detached landed home with its own garden.' },
  // Civic
  { id: 'hospital', name: 'Hospital', category: 'civic', size: [3, 2], cost: 320, upkeep: 22, jobs: 120, services: { health: 1600 }, radius: 11, icon: '🏥', desc: 'Emergency care, wards and a rooftop helipad.' },
  { id: 'clinic', name: 'Polyclinic', category: 'civic', size: [1, 1], cost: 70, upkeep: 5, jobs: 15, services: { health: 400 }, radius: 5, icon: '🩺', desc: 'Neighbourhood GP clinic for everyday health.' },
  { id: 'school', name: 'School', category: 'civic', size: [3, 2], cost: 180, upkeep: 12, jobs: 50, services: { education: 900 }, radius: 9, icon: '🏫', desc: 'Classrooms, a hall and a running track.' },
  { id: 'police', name: 'Police Post', category: 'civic', size: [1, 1], cost: 80, upkeep: 6, jobs: 20, services: { safety: 900 }, radius: 8, icon: '🚓', desc: 'Neighbourhood police centre keeping streets safe.' },
  { id: 'fire', name: 'Fire Station', category: 'civic', size: [2, 1], cost: 90, upkeep: 6, jobs: 20, services: { safety: 900 }, radius: 9, noise: 2, icon: '🚒', desc: 'Engines on standby with a training tower.' },
  { id: 'library', name: 'Library', category: 'civic', size: [2, 2], cost: 90, upkeep: 5, jobs: 12, services: { education: 500, fun: 200 }, radius: 8, icon: '📚', desc: 'Modern public library with a reading garden.' },
  { id: 'cc', name: 'Community Club', category: 'civic', size: [2, 2], cost: 75, upkeep: 4, jobs: 10, services: { fun: 600 }, radius: 7, icon: '🎭', desc: 'Classes, events and a multi-purpose hall.' },
  // Commerce
  { id: 'hawker', name: 'Hawker Centre', category: 'commerce', size: [2, 2], cost: 60, upkeep: 3, jobs: 40, services: { food: 900 }, radius: 7, icon: '🍜', desc: 'Open-air food paradise. Chicken rice, anyone?' },
  { id: 'shophouse', name: 'Shophouses', category: 'commerce', size: [2, 1], cost: 70, upkeep: 3, jobs: 30, services: { shopping: 250, food: 200 }, radius: 5, icon: '🏪', desc: 'Pastel heritage shophouses with five-foot ways.' },
  { id: 'mall', name: 'Shopping Mall', category: 'commerce', size: [3, 3], cost: 240, upkeep: 12, jobs: 200, services: { shopping: 1800, food: 500, fun: 300 }, radius: 11, noise: 2, icon: '🛍️', desc: 'Air-conditioned retail heaven with a glass atrium.' },
  { id: 'office', name: 'Office Tower', category: 'commerce', size: [2, 2], cost: 210, upkeep: 8, jobs: 450, icon: '🏙️', desc: 'Sleek glass skyscraper full of jobs.' },
  { id: 'factory', name: 'Tech Factory', category: 'commerce', size: [3, 2], cost: 160, upkeep: 6, jobs: 320, pollution: 4, noise: 3, icon: '🏭', desc: 'Lots of jobs, but noisy and smoky for neighbours.' },
  // Transport
  { id: 'road', name: 'Street', category: 'transport', size: [1, 1], cost: 5, upkeep: 0, walkable: true, icon: '🛣️', desc: 'Two-lane street. Drag to draw. Corners curve automatically.' },
  { id: 'avenue', name: 'Avenue', category: 'transport', size: [1, 1], cost: 12, upkeep: 0, walkable: true, icon: '🌴', desc: 'Four lanes with a tree-lined median. Carries twice the traffic.' },
  { id: 'highway', name: 'Expressway', category: 'transport', size: [1, 1], cost: 30, upkeep: 1, walkable: true, noise: 1, icon: '🛤️', desc: 'Elevated expressway on pillars. Huge capacity, a little noisy.' },
  { id: 'bridge', name: 'Bridge', category: 'transport', size: [1, 1], cost: 25, upkeep: 1, walkable: true, icon: '🌉', desc: 'Only over water. Connect across lakes and bays.' },
  { id: 'busstop', name: 'Bus Stop', category: 'transport', size: [1, 1], cost: 12, upkeep: 1, services: { transit: 400 }, radius: 5, walkable: true, icon: '🚏', desc: 'Buses loop between all connected stops.' },
  { id: 'mrt', name: 'MRT Station', category: 'transport', size: [3, 1], cost: 260, upkeep: 14, jobs: 25, services: { transit: 2000 }, radius: 10, icon: '🚇', desc: 'Rapid transit. Massive transit coverage.' },
  // Leisure
  { id: 'park', name: 'Park', category: 'leisure', size: [2, 2], cost: 30, upkeep: 1, services: { green: 600, fun: 150 }, radius: 6, walkable: true, icon: '🌳', desc: 'Trees, lawns, a fountain and jogging paths.' },
  { id: 'playground', name: 'Playground', category: 'leisure', size: [1, 1], cost: 15, upkeep: 1, services: { fun: 200, green: 80 }, radius: 4, walkable: true, icon: '🛝', desc: 'Slides and swings for the little ones.' },
  { id: 'lake', name: 'Lake', category: 'leisure', size: [3, 3], cost: 45, upkeep: 1, services: { green: 1000, fun: 200 }, radius: 7, icon: '🏞️', desc: 'Reservoir lake with a boardwalk.' },
  { id: 'stadium', name: 'Football Stadium', category: 'leisure', size: [5, 4], cost: 420, upkeep: 18, jobs: 60, services: { fun: 3500 }, radius: 20, noise: 3, icon: '🏟️', desc: 'Home of your national football team. Floodlit!' },
  { id: 'tree', name: 'Tree', category: 'leisure', size: [1, 1], cost: 2, upkeep: 0, services: { green: 25 }, radius: 2, walkable: true, icon: '🌲', desc: 'A little bit of nature.' },
  // Utility
  { id: 'power', name: 'Power Plant', category: 'utility', size: [3, 3], cost: 250, upkeep: 15, jobs: 60, power: 4000, pollution: 5, noise: 3, icon: '⚡', desc: 'Keeps the lights on. Smoky — keep it away from homes.' },
  { id: 'solar', name: 'Solar Farm', category: 'utility', size: [2, 2], cost: 160, upkeep: 4, jobs: 5, power: 1200, icon: '☀️', desc: 'Clean power. Less output, zero smoke.' },
  { id: 'water', name: 'Water Works', category: 'utility', size: [2, 2], cost: 150, upkeep: 8, jobs: 30, water: 4000, icon: '💧', desc: 'Treats and pumps clean water across the nation.' },
]

export const BASE_DEFS: Record<string, BuildingDef> = Object.fromEntries(defs.map((d) => [d.id, d]))

// Templates that custom sketches can inherit their function from
export const CUSTOM_ROLES: { id: string; label: string }[] = [
  { id: 'hdb', label: 'Homes (flats)' },
  { id: 'condo', label: 'Luxury homes' },
  { id: 'office', label: 'Offices' },
  { id: 'mall', label: 'Shopping' },
  { id: 'hospital', label: 'Hospital' },
  { id: 'school', label: 'School' },
  { id: 'cc', label: 'Community / culture' },
  { id: 'hawker', label: 'Food' },
]

export interface CustomDesign {
  id: string
  name: string
  role: string
  profile: number[] // heights 0..1 per column
  shape: 'block' | 'round'
  height: number // world units for profile=1
  size: number // footprint tiles (square)
  color: string
  material: 'glass' | 'concrete' | 'brick'
  strokes?: [number, number][][] // side-view drawing in sketch-pad pixels
}

export function customDef(c: CustomDesign): BuildingDef {
  const base = BASE_DEFS[c.role] ?? BASE_DEFS.office
  const area = (c.size * c.size) / (base.size[0] * base.size[1])
  const hScale = Math.max(0.5, c.height / 3)
  const k = area * hScale
  const scale = <T extends Partial<Record<string, number>>>(o?: T) =>
    o ? (Object.fromEntries(Object.entries(o).map(([key, v]) => [key, Math.round((v ?? 0) * k)])) as T) : undefined
  return {
    ...base,
    id: c.id,
    name: c.name,
    category: 'custom',
    size: [c.size, c.size],
    cost: Math.round(base.cost * k * 1.1),
    upkeep: Math.round(base.upkeep * k),
    residents: base.residents ? Math.round(base.residents * k) : undefined,
    jobs: base.jobs ? Math.round(base.jobs * k) : undefined,
    services: scale(base.services),
    icon: '✏️',
    desc: `Your own design — works as ${CUSTOM_ROLES.find((r) => r.id === c.role)?.label ?? 'a building'}.`,
  }
}

export function getDef(id: string, customs: CustomDesign[]): BuildingDef | undefined {
  if (BASE_DEFS[id]) return BASE_DEFS[id]
  const c = customs.find((x) => x.id === id)
  return c ? customDef(c) : undefined
}

export interface Placed {
  uid: string
  defId: string
  x: number
  z: number
  rot: number // 0..3
  variant?: number // style index
  color?: string
  label?: string
}

export function dims(def: BuildingDef, rot: number): [number, number] {
  return rot % 2 ? [def.size[1], def.size[0]] : [def.size[0], def.size[1]]
}

export function tilesOf(p: Pick<Placed, 'x' | 'z' | 'rot'>, def: BuildingDef): [number, number][] {
  const [w, d] = dims(def, p.rot)
  const out: [number, number][] = []
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([p.x + i, p.z + j])
  return out
}

export function centerOf(p: Pick<Placed, 'x' | 'z' | 'rot'>, def: BuildingDef): [number, number] {
  const [w, d] = dims(def, p.rot)
  return [p.x + w / 2, p.z + d / 2]
}

/** tile -> world (center of tile) */
export const toWorld = (tx: number, tz: number): [number, number] => [tx - GRID / 2, tz - GRID / 2]
