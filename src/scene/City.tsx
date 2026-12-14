import { memo, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { centerOf, dims, getDef, isRoad, toWorld, type BuildingDef, type CustomDesign, type Placed } from '../game/catalog'
import { useGame } from '../game/store'
import { BUILDINGS } from './buildings'
import { Smoke } from './buildings/Infra'
import { CustomBuilding } from './buildings/Custom'
import { RoadTile } from './Roads'
import { Baked } from './Bake'

type Look = Pick<Placed, 'color' | 'label' | 'variant'>

export function BuildingModel({ def, p, customs, team, team2 }: { def: BuildingDef; p: Look; customs: CustomDesign[]; team?: string; team2?: string }) {
  if (def.category === 'custom') {
    const design = customs.find((c) => c.id === def.id)
    return design ? <CustomBuilding design={design} color={p.color} /> : null
  }
  const C = BUILDINGS[def.id]
  if (!C) return null
  return <C w={def.size[0]} d={def.size[1]} color={p.color} label={p.label} team={team} team2={team2} v={p.variant ?? 0} />
}

/** Cache key: identical-looking buildings share one merged mesh. */
export const lookKey = (def: BuildingDef, p: Look, extra = '', customs?: CustomDesign[]) =>
  `${def.id}|${p.variant ?? 0}|${p.color ?? ''}|${p.label ?? ''}|${extra}|${def.category === 'custom' ? JSON.stringify(customs?.find((c) => c.id === def.id)) : ''}`

export function BakedModel(props: { def: BuildingDef; p: Look; customs: CustomDesign[]; team?: string; team2?: string }) {
  const k = lookKey(props.def, props.p, `${props.team ?? ''}${props.team2 ?? ''}`, props.customs)
  return <Baked k={k}><BuildingModel {...props} /></Baked>
}

const Item = memo(function Item({ p, def, customs, mask, hwMask, selected, team, team2 }: { p: Placed; def: BuildingDef; customs: CustomDesign[]; mask: number; hwMask: number; selected: boolean; team: string; team2: string }) {
  const g = useRef<THREE.Group>(null)
  const born = useRef(performance.now())
  const settled = useRef(false)
  useFrame(() => {
    if (!g.current || settled.current) return
    const k = Math.min(1, (performance.now() - born.current) / 420)
    const e = k === 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 6)
    g.current.scale.set(1, Math.max(0.01, e), 1)
    if (k === 1) settled.current = true
  })
  const [cx, cz] = toWorld(...centerOf(p, def))
  const [w, d] = dims(def, p.rot)

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return
    const s = useGame.getState()
    if (s.phase !== 'build') return
    if (s.tool.mode === 'select') { e.stopPropagation(); s.select(p.uid) }
    else if (s.tool.mode === 'bulldoze') { e.stopPropagation(); s.remove(p.uid) }
  }
  const road = isRoad(def.id)

  return (
    <group position={[cx, 0, cz]} onClick={onClick}>
      <group ref={g}>
        {road ? (
          <Baked k={`road|${def.id}|${mask}|${hwMask}`}><RoadTile mask={mask} hwMask={hwMask} kind={def.id as 'road'} /></Baked>
        ) : (
          <group rotation={[0, -p.rot * Math.PI / 2, 0]}>
            <BakedModel def={def} p={p} customs={customs} team={def.id === 'stadium' ? team : undefined} team2={def.id === 'stadium' ? team2 : undefined} />
            {def.id === 'power' && <Smoke points={[[-0.75, -0.6], [0.2, -0.75], [1.05, -0.1]]} />}
          </group>
        )}
      </group>
      {selected && (
        <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w + 0.1, d + 0.1]} />
          <meshBasicMaterial color="#2ec4b6" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
})

export function City() {
  const placed = useGame((s) => s.placed)
  const customs = useGame((s) => s.customs)
  const selected = useGame((s) => s.selected)
  const team = useGame((s) => s.team)
  const teamColor = useGame((s) => s.teamColor)
  const team2 = useGame((s) => s.teamColor2)

  const roads = useMemo(() => {
    const all = new Map<string, string>()
    for (const p of placed) if (isRoad(p.defId)) all.set(`${p.x},${p.z}`, p.defId)
    return all
  }, [placed])

  return (
    <group>
      {placed.map((p) => {
        const def = getDef(p.defId, customs)
        if (!def) return null
        let mask = 0, hwMask = 0
        if (isRoad(def.id)) {
          ;[[1, 0, 1], [-1, 0, 2], [0, 1, 4], [0, -1, 8]].forEach(([dx, dz, b]) => {
            const k = roads.get(`${p.x + dx},${p.z + dz}`)
            if (k) mask |= b
            if (k === 'highway') hwMask |= b
          })
        }
        const pc = def.id === 'stadium' && !p.color ? { ...p, color: teamColor } : p
        return <Item key={p.uid} p={pc} def={def} customs={customs} mask={mask} hwMask={hwMask} selected={selected === p.uid} team={team} team2={team2} />
      })}
    </group>
  )
}
