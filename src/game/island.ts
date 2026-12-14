import { GRID } from './catalog'

/** A random organic island shape. Coordinates are tile units, origin at the grid centre. */
export interface Island {
  seed: number
  land: (wx: number, wz: number) => boolean // any world point
  buildable: (tx: number, tz: number) => boolean // whole tile on land
  water: (tx: number, tz: number) => boolean // tile inside the grid but over water (bridges)
  outline: [number, number][]
  coast: [number, number][] // beach line, slightly outside
  lake?: { x: number; z: number; r: number }
}

function rng(seed: number) {
  let s = (seed % 2147483646) + 1
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

const cache = new Map<number, Island>()

export function makeIsland(seed: number): Island {
  const hit = cache.get(seed)
  if (hit) return hit
  const r = rng(seed)
  const base = 13 + r() * 3
  const harmonics = [...Array(6)].map((_, i) => ({ k: i + 2, a: (r() * 2.6) / (1 + i * 0.35), p: r() * Math.PI * 2 }))
  // a couple of peninsulas / bays for character
  const lobes = [...Array(2 + Math.floor(r() * 2))].map(() => ({ at: r() * Math.PI * 2, w: 0.25 + r() * 0.35, h: (r() < 0.65 ? 1 : -0.7) * (2.5 + r() * 3) }))
  const stretch = 0.85 + r() * 0.3
  const radius = (t: number) => {
    let v = base
    for (const h of harmonics) v += h.a * Math.sin(h.k * t + h.p)
    for (const l of lobes) {
      const d = Math.atan2(Math.sin(t - l.at), Math.cos(t - l.at))
      v += l.h * Math.exp(-(d * d) / (2 * l.w * l.w))
    }
    return Math.min(GRID / 2 - 0.6, Math.max(7, v))
  }
  const lake = r() < 0.55 ? { x: (r() - 0.5) * 10, z: (r() - 0.5) * 10, r: 1.8 + r() * 1.6 } : undefined
  const land = (wx: number, wz: number) => {
    const x = wx / stretch, z = wz * stretch
    const inside = Math.hypot(x, z) < radius(Math.atan2(z, x))
    if (!inside) return false
    if (lake && Math.hypot(wx - lake.x, wz - lake.z) < lake.r) return false
    return true
  }
  const off = GRID / 2
  const buildable = (tx: number, tz: number) => {
    if (tx < 0 || tz < 0 || tx >= GRID || tz >= GRID) return false
    const x = tx - off, z = tz - off
    return land(x + 0.05, z + 0.05) && land(x + 0.95, z + 0.05) && land(x + 0.05, z + 0.95) && land(x + 0.95, z + 0.95)
  }
  const water = (tx: number, tz: number) => tx >= 0 && tz >= 0 && tx < GRID && tz < GRID && !land(tx - off + 0.5, tz - off + 0.5)
  const N = 160
  const ring = (pad: number) => [...Array(N)].map((_, i) => {
    const t = (i / N) * Math.PI * 2
    const rr = radius(t) + pad
    return [Math.cos(t) * rr * stretch, Math.sin(t) * rr / stretch] as [number, number]
  })
  const isl: Island = { seed, land, buildable, water, outline: ring(0), coast: ring(1.4), lake }
  cache.set(seed, isl)
  return isl
}

export const newSeed = () => Math.floor(Math.random() * 1e9) + 1
