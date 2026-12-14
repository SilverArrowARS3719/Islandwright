import { describe, expect, it } from 'vitest'
import { CELL, PAD_GROUND, rects, sketchMask } from './sketch'

const line = (a: [number, number], b: [number, number]): [number, number][] => [a, b]

describe('sketchMask', () => {
  it('fills a house outline (walls + triangle roof) standing on the ground', () => {
    const G = PAD_GROUND
    const m = sketchMask([[[100, G], [100, 200], [170, 130], [240, 200], [240, G]]])!
    const at = (x: number, y: number) => m.solid[Math.floor(y / CELL) * m.cols + Math.floor(x / CELL)]
    expect(at(170, 280)).toBe(1) // inside walls
    expect(at(170, 160)).toBe(1) // inside roof triangle
    expect(at(110, 150)).toBe(0) // beside the roof, outside
    expect(at(50, 300)).toBe(0)
  })
  it('turns a small closed box inside a wall into a window', () => {
    const G = PAD_GROUND
    const house = [[100, G], [100, 150], [260, 150], [260, G]] as [number, number][]
    const win = [[150, 200], [190, 200], [190, 230], [150, 230], [150, 200]] as [number, number][]
    const m = sketchMask([house, win])!
    expect(m.glass[Math.floor(215 / CELL) * m.cols + Math.floor(170 / CELL)]).toBe(1)
    expect(m.glass[Math.floor(300 / CELL) * m.cols + Math.floor(230 / CELL)]).toBe(0)
  })
  it('keeps open strokes as thin solid lines instead of a blob', () => {
    const m = sketchMask([line([60, 100], [200, 300])])!
    const n = m.solid.reduce((a, b) => a + b, 0)
    expect(n).toBeLessThan(200)
  })
  it('rects covers every set cell exactly once', () => {
    const g = new Uint8Array([1, 1, 0, 1, 1, 1, 0, 1, 1])
    const cover = rects(g, 3, 3).reduce((a, [, , w, h]) => a + w * h, 0)
    expect(cover).toBe(7)
  })
})
