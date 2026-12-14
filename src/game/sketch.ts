/** Turns side-view pen strokes into a cell grid: what is solid wall, what is pen line, what is glass. */
export const PAD_W = 340, PAD_H = 400, PAD_GROUND = PAD_H - 40
export const CELL = 5
const COLS = PAD_W / CELL, ROWS = PAD_GROUND / CELL

export interface SketchMask {
  cols: number; rows: number
  solid: Uint8Array // 1 = part of the building
  ink: Uint8Array // 1 = a drawn line (rendered as dark trim)
  glass: Uint8Array // 1 = small enclosed area (rendered as a window)
  minC: number; maxC: number; minR: number; maxR: number // bounds of solid (rows count from top)
}

const idx = (c: number, r: number) => r * COLS + c

export function sketchMask(strokes: [number, number][][]): SketchMask | null {
  const ink = new Uint8Array(COLS * ROWS)
  const stamp = (x: number, y: number) => {
    const c = Math.floor(x / CELL), r = Math.floor(Math.min(PAD_GROUND - 0.01, y) / CELL)
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) ink[idx(c, r)] = 1
  }
  for (const st of strokes) {
    if (st.length === 1) stamp(st[0][0], st[0][1])
    for (let i = 1; i < st.length; i++) {
      const [ax, ay] = st[i - 1], [bx, by] = st[i]
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 2)))
      for (let k = 0; k <= n; k++) stamp(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n)
    }
  }
  // thicken lines by one cell so small gaps between strokes still close a shape
  const wall = new Uint8Array(ink)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (ink[idx(c, r)])
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cc = c + dc, rr = r + dr
      if (cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS) wall[idx(cc, rr)] = 1
    }
  // flood the outside from the top, left and right edges; the ground closes the bottom
  const outside = new Uint8Array(COLS * ROWS)
  const stack: number[] = []
  const push = (c: number, r: number) => { const i = idx(c, r); if (!wall[i] && !outside[i]) { outside[i] = 1; stack.push(i) } }
  for (let c = 0; c < COLS; c++) push(c, 0)
  for (let r = 0; r < ROWS; r++) { push(0, r); push(COLS - 1, r) }
  while (stack.length) {
    const i = stack.pop()!, c = i % COLS, r = (i - c) / COLS
    if (c > 0) push(c - 1, r); if (c < COLS - 1) push(c + 1, r)
    if (r > 0) push(c, r - 1); if (r < ROWS - 1) push(c, r + 1)
  }
  const solid = new Uint8Array(COLS * ROWS)
  let minC = COLS, maxC = -1, minR = ROWS, maxR = -1
  for (let i = 0; i < solid.length; i++) if (!outside[i]) {
    solid[i] = 1
    const c = i % COLS, r = (i - c) / COLS
    minC = Math.min(minC, c); maxC = Math.max(maxC, c); minR = Math.min(minR, r); maxR = Math.max(maxR, r)
  }
  if (maxC < 0) return null
  // enclosed pockets that are small compared with the whole drawing become windows
  const glass = new Uint8Array(COLS * ROWS)
  const seen = new Uint8Array(COLS * ROWS)
  const total = solid.reduce((a, b) => a + b, 0)
  for (let s = 0; s < solid.length; s++) {
    if (!solid[s] || wall[s] || seen[s]) continue
    const comp: number[] = [s]; seen[s] = 1
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k], c = i % COLS, r = (i - c) / COLS
      for (const [cc, rr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
        if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue
        const j = idx(cc, rr)
        if (solid[j] && !wall[j] && !seen[j]) { seen[j] = 1; comp.push(j) }
      }
    }
    if (comp.length <= Math.max(6, total * 0.08)) for (const i of comp) glass[i] = 1
  }
  return { cols: COLS, rows: ROWS, solid, ink, glass, minC, maxC, minR, maxR }
}

/** Greedy merge of set cells into rectangles [c, r, w, h] (rows from top). */
export function rects(m: Uint8Array, cols: number, rows: number): [number, number, number, number][] {
  const used = new Uint8Array(m.length), out: [number, number, number, number][] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!m[r * cols + c] || used[r * cols + c]) continue
    let w = 1
    while (c + w < cols && m[r * cols + c + w] && !used[r * cols + c + w]) w++
    let h = 1
    grow: while (r + h < rows) {
      for (let k = 0; k < w; k++) if (!m[(r + h) * cols + c + k] || used[(r + h) * cols + c + k]) break grow
      h++
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) used[(r + y) * cols + c + x] = 1
    out.push([c, r, w, h])
  }
  return out
}
