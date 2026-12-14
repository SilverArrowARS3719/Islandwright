import { GRID, isRoad, tilesOf, type BuildingDef, type Placed } from './catalog'

export type Tile = [number, number]
const key = (x: number, z: number) => x * 1000 + z

export class RoadGraph {
  roads = new Set<number>()
  list: Tile[] = []
  constructor(placed: Placed[]) {
    for (const p of placed) if (isRoad(p.defId)) { this.roads.add(key(p.x, p.z)); this.list.push([p.x, p.z]) }
  }
  has(x: number, z: number) { return this.roads.has(key(x, z)) }

  /** A road tile touching the building, or null. */
  entry(p: Placed, def: BuildingDef): Tile | null {
    for (const [x, z] of tilesOf(p, def))
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]])
        if (this.has(x + dx, z + dz)) return [x + dx, z + dz]
    return null
  }

  /** BFS shortest road path (inclusive). */
  path(a: Tile, b: Tile): Tile[] | null {
    if (!this.has(...a) || !this.has(...b)) return null
    const start = key(...a), goal = key(...b)
    const prev = new Map<number, number>([[start, -1]])
    const q = [start]
    for (let i = 0; i < q.length; i++) {
      const c = q[i]
      if (c === goal) break
      const x = Math.floor(c / 1000), z = c % 1000
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz
        if (nx < 0 || nz < 0 || nx >= GRID || nz >= GRID) continue
        const n = key(nx, nz)
        if (this.roads.has(n) && !prev.has(n)) { prev.set(n, c); q.push(n) }
      }
    }
    if (!prev.has(goal)) return null
    const out: Tile[] = []
    for (let c = goal; c !== -1; c = prev.get(c)!) out.push([Math.floor(c / 1000), c % 1000])
    return out.reverse()
  }
}
