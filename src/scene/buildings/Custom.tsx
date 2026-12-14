import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { CustomDesign } from '../../game/catalog'
import { rects, sketchMask, type SketchMask } from '../../game/sketch'
import { B, facade, mat } from '../kit'

const STYLE = { glass: 'glass', concrete: 'concrete', brick: 'brick' } as const

/** Box per rectangle, merged, with world-space UVs so the facade tiles evenly (one row of windows per storey). */
function boxes(list: [number, number, number, number, number, number][]) {
  if (!list.length) return null
  const geos = list.map(([x, y, z, w, h, d]) => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g
  })
  const g = mergeGeometries(geos)!
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i))
    const u = nx > 0.5 ? pos.getZ(i) : pos.getX(i)
    const v = ny > 0.5 ? pos.getZ(i) : pos.getY(i)
    uv.setXY(i, u / 0.6, v / 0.28)
  }
  return g
}

function fromMask(m: SketchMask, W: number, stretch: number, round: boolean) {
  const cell = W / (m.maxC - m.minC + 1)
  const ch = cell * stretch
  const D = W * 0.8
  const cx = (m.minC + m.maxC + 1) / 2
  const X = (c: number) => (c - cx) * cell
  const Y = (r: number) => (m.maxR + 1 - r) * ch // rows count from the top; lowest solid row sits on the ground
  if (round) {
    // revolve: radius of each row = widest extent from the centre
    const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)]
    for (let r = m.maxR; r >= m.minR; r--) {
      let ext = 0
      for (let c = m.minC; c <= m.maxC; c++) if (m.solid[r * m.cols + c]) ext = Math.max(ext, Math.abs(X(c + 0.5)) + cell / 2)
      if (ext === 0) continue
      pts.push(new THREE.Vector2(ext, Y(r + 1)), new THREE.Vector2(ext, Y(r)))
    }
    pts.push(new THREE.Vector2(0.001, pts[pts.length - 1].y))
    const g = new THREE.LatheGeometry(pts, 48)
    const uv = g.attributes.uv, pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) uv.setXY(i, uv.getX(i) * W * 5, pos.getY(i) / 0.28)
    return { body: g, ink: null, glass: null }
  }
  const body = boxes(rects(m.solid, m.cols, m.rows).map(([c, r, w, h]) => [X(c + w / 2), Y(r + h / 2), 0, w * cell, h * ch, D]))
  // pen lines and windows on the front and back faces
  const onFaces = (grid: Uint8Array, t: number, inset: number) => {
    const out: [number, number, number, number, number, number][] = []
    for (const [c, r, w, h] of rects(grid, m.cols, m.rows)) for (const s of [-1, 1])
      out.push([X(c + w / 2), Y(r + h / 2), s * (D / 2 + t / 2 - inset), w * cell - 0.001, h * ch - 0.001, t])
    return boxes(out)
  }
  const inkOnly = m.ink.map((v, i) => (v && m.solid[i] ? 1 : 0))
  return { body, ink: onFaces(inkOnly, 0.018, 0), glass: onFaces(m.glass, 0.01, 0.004) }
}

export function CustomBuilding({ design, color }: { design: CustomDesign; color?: string }) {
  const { profile, shape, height, size, material, strokes } = design
  const tint = color ?? design.color
  const W = size - 0.2
  const geo = useMemo(() => {
    if (strokes?.length) {
      const m = sketchMask(strokes)
      return m ? fromMask(m, W, height / 4, shape === 'round') : null
    }
    // designs saved before the mask-based studio
    const N = profile.length
    const s = new THREE.Shape()
    s.moveTo(-W / 2, 0)
    profile.forEach((h, i) => s.lineTo(-W / 2 + ((i + 0.5) / N) * W, Math.max(0.15, h * height)))
    s.lineTo(W / 2, 0)
    s.lineTo(-W / 2, 0)
    const g = new THREE.ExtrudeGeometry(s, { depth: W * 0.8, bevelEnabled: false })
    g.translate(0, 0, -W * 0.4)
    return { body: g, ink: null, glass: null }
  }, [profile, strokes, shape, height, W])
  const m = facade(STYLE[material], 1, 1, tint)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[size - 0.06, 0.04, size - 0.06]} m={mat('#d9d3c5', 0.95)} />
      {geo?.body && <mesh geometry={geo.body} material={m} position={[0, 0.04, 0]} castShadow receiveShadow />}
      {geo?.ink && <mesh geometry={geo.ink} material={mat('#2b2f36', 0.6)} position={[0, 0.04, 0]} castShadow />}
      {geo?.glass && <mesh geometry={geo.glass} material={mat('#8fd0e8', 0.08, 0.5)} position={[0, 0.04, 0]} />}
    </group>
  )
}
