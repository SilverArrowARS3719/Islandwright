import { describe, expect, it } from 'vitest'
import { BASE_DEFS, type Placed } from './catalog'
import { computeMorale, computeRating, computeStats, finalScore } from './sim'

const P = (defId: string, x: number, z: number): { p: Placed; def: (typeof BASE_DEFS)[string] } => ({ p: { uid: defId + x + z, defId, x, z, rot: 0 }, def: BASE_DEFS[defId] })
const road = (x0: number, x1: number, z: number) => Array.from({ length: x1 - x0 + 1 }, (_, i) => P('road', x0 + i, z))

describe('sim', () => {
  const base = [...road(0, 20, 5), P('hdb', 2, 3), P('hdb', 5, 3), P('school', 8, 3), P('hawker', 11, 3), P('park', 13, 3), P('mall', 15, 2), P('police', 7, 4), P('busstop', 4, 6), P('playground', 1, 4), P('solar', 0, 6), P('water', 12, 6)]

  it('unconnected buildings do not house anyone', () => {
    expect(computeStats([P('hdb', 10, 10)], 1).population).toBe(0)
    expect(computeStats(base, 1).population).toBe(450)
    expect(computeMorale(computeStats(base, 1))).toBeGreaterThan(0)
  })

  it('a hospital near homes raises health coverage and morale', () => {
    const before = computeStats(base, 1)
    const after = computeStats([...base, P('hospital', 8, 6)], 1)
    expect(before.coverage.health).toBe(0)
    expect(after.coverage.health).toBe(1)
    expect(computeMorale(after)).toBeGreaterThan(computeMorale(before))
  })

  it('pollution near homes hurts morale', () => {
    const clean = computeStats([...base, P('power', 14, 6)], 1)
    const dirty = computeStats([...base, P('power', 3, 6)], 1)
    expect(dirty.pollution).toBeGreaterThan(clean.pollution)
    expect(computeMorale(dirty)).toBeLessThan(computeMorale(clean))
  })

  it('rating and final score stay in range', () => {
    const s = computeStats(base, 1)
    const r = computeRating(s, computeMorale(s), 100)
    expect(r).toBeGreaterThanOrEqual(0)
    expect(r).toBeLessThanOrEqual(100)
    expect(finalScore([50, 60, 70])).toBe(64)
    expect(finalScore([])).toBe(0)
  })
})
