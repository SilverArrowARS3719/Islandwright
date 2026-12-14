import { useEffect, useRef, useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { GRID, ROADS, centerOf, dims, getDef, toWorld } from '../game/catalog'
import { useGame } from '../game/store'
import { BakedModel } from './City'
import { RoadTile } from './Roads'

const PAINT = new Set(['tree'])

/** Road drag: straight along the longer axis, then one turn to the cursor. */
export function lPath(a: [number, number], b: [number, number]): [number, number][] {
  const out: [number, number][] = []
  const xFirst = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1])
  let [x, z] = a
  out.push([x, z])
  const step = (axis: 0 | 1) => { while ((axis ? z : x) !== b[axis]) { if (axis) z += Math.sign(b[1] - z); else x += Math.sign(b[0] - x); out.push([x, z]) } }
  if (xFirst) { step(0); step(1) } else { step(1); step(0) }
  return out
}

export function Placement() {
  const tool = useGame((s) => s.tool)
  const customs = useGame((s) => s.customs)
  useGame((s) => s.placed) // re-render ghost validity after placing
  const [hover, setHover] = useState<[number, number] | null>(null)
  const painting = useRef(false)
  const def = tool.mode === 'place' && tool.defId ? getDef(tool.defId, customs) : undefined

  const [anchor, setAnchor] = useState<[number, number] | null>(null)
  const route = useRef<[number, number][]>([])
  useEffect(() => {
    const up = () => {
      painting.current = false
      if (route.current.length) {
        const s = useGame.getState()
        for (const [x, z] of route.current) s.place(s.tool.defId!, x, z, 0, true)
        route.current = []
      }
      setAnchor(null)
    }
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      const s = useGame.getState()
      if (e.key === 'r' || e.key === 'R') s.setTool({ rot: (s.tool.rot + 1) % 4 })
      if (e.key === 'Escape') s.setTool({ mode: 'select', defId: undefined })
    }
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('keydown', key) }
  }, [])

  const tileAt = (e: ThreeEvent<PointerEvent>): [number, number] => {
    if (!def) return [Math.floor(e.point.x + GRID / 2), Math.floor(e.point.z + GRID / 2)]
    const [w, d] = dims(def, tool.rot)
    // anchor footprint so cursor sits at its center
    return [Math.round(e.point.x + GRID / 2 - w / 2), Math.round(e.point.z + GRID / 2 - d / 2)]
  }

  const tryPlace = (t: [number, number]) => {
    if (!def || !tool.defId) return
    useGame.getState().place(tool.defId, t[0], t[1], tool.rot)
  }

  const last = useRef<[number, number] | null>(null)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const t = tileAt(e)
    if (!hover || hover[0] !== t[0] || hover[1] !== t[1]) {
      setHover(t)
      if (painting.current && def && PAINT.has(def.id)) {
        // fill every tile between the last one and this one so fast drags leave no gaps (4-connected)
        let [x, z] = last.current ?? t
        while (x !== t[0] || z !== t[1]) {
          if (Math.abs(t[0] - x) >= Math.abs(t[1] - z)) x += Math.sign(t[0] - x); else z += Math.sign(t[1] - z)
          useGame.getState().place(tool.defId!, x, z, tool.rot, true)
        }
        last.current = t
      }
    }
  }
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0 || tool.mode !== 'place') return
    const t = tileAt(e)
    if (def && ROADS.has(def.id)) { setAnchor(t); route.current = [t]; return }
    if (def && PAINT.has(def.id)) { painting.current = true; last.current = t }
    tryPlace(t)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return
    if (tool.mode === 'select') useGame.getState().select(undefined)
  }

  if (anchor && hover) route.current = lPath(anchor, hover)
  let ghost = null
  if (anchor && def) {
    const gs = useGame.getState()
    ghost = (
      <group>
        {route.current.map(([x, z]) => {
          const ok = gs.canPlace(def.id, x, z, 0)
          return (
            <mesh key={`${x},${z}`} position={[x + 0.5 - GRID / 2, 0.08, z + 0.5 - GRID / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.92, 0.92]} />
              <meshBasicMaterial color={ok ? '#2ec4b6' : '#ff4d4d'} transparent opacity={ok ? 0.55 : 0.25} depthWrite={false} />
            </mesh>
          )
        })}
      </group>
    )
  } else if (def && hover) {
    const gs = useGame.getState()
    const ok = gs.canPlace(def.id, hover[0], hover[1], tool.rot) && (gs.unlimited || def.cost <= gs.budget)
    const p = { x: hover[0], z: hover[1], rot: tool.rot }
    const [cx, cz] = toWorld(...centerOf(p, def))
    const [w, d] = dims(def, tool.rot)
    ghost = (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color={ok ? '#2ec4b6' : '#ff4d4d'} transparent opacity={0.45} depthWrite={false} />
        </mesh>
        {def.radius && def.services ? (
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[def.radius * 2 + w, def.radius * 2 + d]} />
            <meshBasicMaterial color="#ffd166" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        ) : null}
        {ROADS.has(def.id)
          ? <RoadTile mask={0} kind={def.id as 'road'} />
          : <group rotation={[0, -tool.rot * Math.PI / 2, 0]} scale={[1, 0.98, 1]}>
            <BakedModel def={def} p={{ variant: tool.variant }} customs={customs} />
          </group>}
      </group>
    )
  }

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} onPointerMove={onMove} onPointerDown={onDown} onClick={onClick} onPointerLeave={() => setHover(null)}>
        <planeGeometry args={[GRID, GRID]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {tool.mode === 'bulldoze' && hover && (
        <mesh position={[hover[0] + 0.5 - GRID / 2, 0.1, hover[1] + 0.5 - GRID / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#ff4d4d" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      )}
      {ghost}
    </group>
  )
}
