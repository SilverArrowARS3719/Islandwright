import { useMemo } from 'react'
import * as THREE from 'three'
import { B, Cyl, Label, Tower, Tree, glow, mat, type FacadeStyle } from '../kit'
import type { BProps } from './types'

const FL = 0.28 // one storey in world units (≈3 m)

/** Triangular prism roof (gable) of width w (across), length d, height h. */
function Gable({ p, w, d, h, color, r = 0 }: { p: [number, number, number]; w: number; d: number; h: number; color: string; r?: number }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)])
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
    g.translate(0, 0, -d / 2)
    return g
  }, [w, d, h])
  return <mesh geometry={geo} position={p} rotation={[0, r, 0]} material={mat(color, 0.75)} castShadow receiveShadow />
}

function Hip({ p, w, d, h, color }: { p: [number, number, number]; w: number; d: number; h: number; color: string }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, Math.PI / 4, 0]} scale={[w / Math.SQRT2, 1, d / Math.SQRT2]} material={mat(color, 0.75)} castShadow>
      <cylinderGeometry args={[0, 1, h, 4, 1]} />
    </mesh>
  )
}

function Pool({ p, w, d }: { p: [number, number, number]; w: number; d: number }) {
  return (
    <group position={p}>
      <B p={[0, 0.02, 0]} s={[w + 0.08, 0.04, d + 0.08]} m={mat('#f6f1e6', 0.6)} />
      <B p={[0, 0.042, 0]} s={[w, 0.01, d]} m={mat('#38b6d8', 0.05, 0.15)} />
    </group>
  )
}

function Plaza({ w, d, color = '#ddd6c6' }: { w: number; d: number; color?: string }) {
  return <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat(color, 0.95)} />
}

/* ======================================================================== HDB */
type HdbForm = 'slab' | 'point' | 'twin' | 'L' | 'U' | 'stepped' | 'butterfly' | 'cross' | 'courtyard' | 'tower'
type Roof = 'flat' | 'crown' | 'pitched' | 'garden' | 'pergola'
interface HdbP { name: string; form: HdbForm; floors: number; tint: string; accent: string; roof: Roof; stripe: boolean }
export const HDB_STYLES: HdbP[] = [
  { name: 'Classic Slab', form: 'slab', floors: 12, tint: '#fff6e6', accent: '#e76f51', roof: 'flat', stripe: true },
  { name: 'Point Block', form: 'point', floors: 22, tint: '#eef4ff', accent: '#457b9d', roof: 'crown', stripe: true },
  { name: 'Sky Twins', form: 'twin', floors: 30, tint: '#f1f1ee', accent: '#2a9d8f', roof: 'garden', stripe: false },
  { name: 'Corner L', form: 'L', floors: 14, tint: '#f3fff0', accent: '#52b788', roof: 'pergola', stripe: true },
  { name: 'Courtyard U', form: 'U', floors: 10, tint: '#fff1f1', accent: '#e5989b', roof: 'flat', stripe: false },
  { name: 'Terraced Steps', form: 'stepped', floors: 18, tint: '#fffbea', accent: '#f4a261', roof: 'garden', stripe: false },
  { name: 'Butterfly Wings', form: 'butterfly', floors: 16, tint: '#f0f7ff', accent: '#6b4fd8', roof: 'crown', stripe: true },
  { name: 'Heritage Gable', form: 'slab', floors: 9, tint: '#fff3dc', accent: '#9c2c2c', roof: 'pitched', stripe: false },
  { name: 'Cross Tower', form: 'cross', floors: 24, tint: '#f5f5f5', accent: '#264653', roof: 'crown', stripe: true },
  { name: 'Waterfront Ring', form: 'courtyard', floors: 13, tint: '#e9fbff', accent: '#00a6c8', roof: 'pergola', stripe: false },
]

function HdbBlock({ x, z, w, d, floors, st, rot = 0 }: { x: number; z: number; w: number; d: number; floors: number; st: HdbP; rot?: number }) {
  const H = floors * FL
  const accent = mat(st.accent, 0.6)
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[-1, 1].map((i) => [-1, 1].map((j) => <B key={`${i}${j}`} p={[i * (w / 2 - 0.05), 0.12, j * (d / 2 - 0.05)]} s={[0.06, 0.24, 0.06]} m={mat('#ece4d4')} />))}
      <Tower p={[0, 0.24, 0]} s={[w, H, d]} style="hdb" floors={floors} tint={st.tint} />
      <B p={[0, 0.24 + H + 0.05, 0]} s={[w + 0.04, 0.1, d + 0.04]} m={accent} />
      {st.stripe && <B p={[0, 0.24 + H / 2, d / 2 + 0.02]} s={[Math.min(0.18, w * 0.2), H, 0.04]} m={accent} />}
      {st.roof === 'crown' && <>
        {[-1, 1].map((s) => <B key={s} p={[s * (w / 2 - 0.03), 0.24 + H + 0.3, 0]} s={[0.05, 0.4, d]} m={accent} />)}
        <B p={[0, 0.24 + H + 0.5, 0]} s={[w, 0.05, d]} m={accent} />
      </>}
      {st.roof === 'pitched' && <Gable p={[0, 0.24 + H + 0.1, 0]} w={d + 0.1} d={w + 0.1} h={0.35} color={st.accent} r={Math.PI / 2} />}
      {st.roof === 'garden' && <>
        <B p={[0, 0.24 + H + 0.12, 0]} s={[w - 0.1, 0.04, d - 0.1]} m={mat('#7fb069')} />
        <Tree p={[w / 4, 0.24 + H + 0.12, 0]} s={0.6} kind={1} />
        <Tree p={[-w / 4, 0.24 + H + 0.12, 0]} s={0.5} kind={3} />
      </>}
      {st.roof === 'pergola' && [...Array(5)].map((_, i) => <B key={i} p={[-w / 2 + (i + 0.5) * w / 5, 0.24 + H + 0.3, 0]} s={[0.03, 0.03, d]} m={accent} />)}
      {st.roof !== 'pitched' && <B p={[w * 0.25, 0.24 + H + 0.2, 0]} s={[0.25, 0.2, 0.22]} m={mat('#f0ebe0')} />}
    </group>
  )
}

export function HDBStyled({ v = 0, color, label }: BProps & { v?: number }) {
  const st = { ...HDB_STYLES[v % 10], ...(color ? { accent: color } : {}) }
  const f = st.floors
  const blocks: { x: number; z: number; w: number; d: number; f: number; r?: number }[] = {
    slab: [{ x: 0, z: 0, w: 1.75, d: 0.75, f }],
    point: [{ x: 0, z: 0, w: 1.0, d: 1.0, f }],
    twin: [{ x: -0.45, z: 0, w: 0.75, d: 0.85, f }, { x: 0.45, z: 0, w: 0.75, d: 0.85, f: f - 3 }],
    L: [{ x: 0.1, z: -0.5, w: 1.6, d: 0.6, f }, { x: -0.5, z: 0.3, w: 0.6, d: 1.0, f: f - 2 }],
    U: [{ x: 0, z: -0.6, w: 1.75, d: 0.5, f }, { x: -0.62, z: 0.25, w: 0.5, d: 1.2, f }, { x: 0.62, z: 0.25, w: 0.5, d: 1.2, f }],
    stepped: [{ x: -0.6, z: 0, w: 0.58, d: 0.9, f }, { x: 0, z: 0, w: 0.58, d: 0.9, f: Math.round(f * 0.75) }, { x: 0.6, z: 0, w: 0.58, d: 0.9, f: Math.round(f * 0.5) }],
    butterfly: [{ x: -0.42, z: 0, w: 0.95, d: 0.55, f, r: 0.4 }, { x: 0.42, z: 0, w: 0.95, d: 0.55, f, r: -0.4 }],
    cross: [{ x: 0, z: 0, w: 1.5, d: 0.5, f }, { x: 0, z: 0, w: 0.5, d: 1.5, f: f - 1 }],
    courtyard: [{ x: 0, z: -0.65, w: 1.8, d: 0.45, f }, { x: 0, z: 0.65, w: 1.8, d: 0.45, f: f - 2 }, { x: -0.68, z: 0, w: 0.44, d: 0.85, f: f - 4 }, { x: 0.68, z: 0, w: 0.44, d: 0.85, f: f - 4 }],
    tower: [{ x: 0, z: 0, w: 0.9, d: 0.9, f }],
  }[st.form]
  const sky = st.form === 'twin'
  return (
    <group>
      <Plaza w={2} d={2} />
      {blocks.map((b, i) => <HdbBlock key={i} x={b.x} z={b.z} w={b.w} d={b.d} floors={b.f} st={st} rot={b.r} />)}
      {sky && [0.55, 1].map((k) => <B key={k} p={[0, 0.24 + f * FL * k * 0.9, 0]} s={[0.4, 0.12, 0.5]} m={glow('#d8f3ff', 0.15)} />)}
      <Label text={label ?? `BLK ${100 + v * 11}`} p={[blocks[0].x, 0.24 + blocks[0].f * FL - 0.2, blocks[0].z + blocks[0].d / 2 + 0.05]} w={0.42} size={0.08} bg={st.accent} />
      <Tree p={[0.82, 0, 0.82]} s={1} kind={1} />
      <Tree p={[-0.82, 0, 0.82]} s={0.85} kind={0} />
      <B p={[0.3, 0.05, 0.85]} s={[0.3, 0.04, 0.12]} m={mat('#8a5a3b')} />
    </group>
  )
}

/* ======================================================================== CONDO */
type CondoForm = 'tower' | 'twin' | 'twist' | 'round' | 'stack' | 'sail' | 'villas' | 'stepped' | 'slim' | 'curve'
interface CondoP { name: string; form: CondoForm; floors: number; glass: string; accent: string; facade: FacadeStyle }
export const CONDO_STYLES: CondoP[] = [
  { name: 'Azure Tower', form: 'tower', floors: 20, glass: '#c9ecf5', accent: '#2ec4b6', facade: 'glass' },
  { name: 'Twin Residences', form: 'twin', floors: 24, glass: '#d9e8ff', accent: '#457b9d', facade: 'glass' },
  { name: 'The Twist', form: 'twist', floors: 26, glass: '#e3f6f1', accent: '#ffffff', facade: 'glass' },
  { name: 'Orbit Round', form: 'round', floors: 22, glass: '#dcefff', accent: '#ffc94d', facade: 'glass' },
  { name: 'Stacked Blocks', form: 'stack', floors: 6, glass: '#fff3e0', accent: '#2a9d8f', facade: 'warm' },
  { name: 'Sail Bay', form: 'sail', floors: 24, glass: '#e8f4ff', accent: '#e76f51', facade: 'glass' },
  { name: 'Garden Villas', form: 'villas', floors: 3, glass: '#fff8ee', accent: '#8d6e63', facade: 'warm' },
  { name: 'Cascade Terraces', form: 'stepped', floors: 16, glass: '#f4f1ea', accent: '#6a994e', facade: 'concrete' },
  { name: 'Needle Penthouse', form: 'slim', floors: 34, glass: '#d6dbe4', accent: '#1d3557', facade: 'office' },
  { name: 'Crescent', form: 'curve', floors: 18, glass: '#f0f6ff', accent: '#ff8fab', facade: 'glass' },
]

function Balconies({ x, z, w, d, floors, base, color, every = 2 }: { x: number; z: number; w: number; d: number; floors: number; base: number; color: string; every?: number }) {
  return <>{[...Array(Math.floor(floors / every))].map((_, i) => <B key={i} p={[x, base + (i + 1) * FL * every, z + d / 2 + 0.03]} s={[w + 0.04, 0.025, 0.07]} m={mat(color, 0.5)} />)}</>
}

export function CondoStyled({ v = 0, color }: BProps & { v?: number }) {
  const st = { ...CONDO_STYLES[v % 10], ...(color ? { accent: color } : {}) }
  const f = st.floors, base = 0.3, H = f * FL
  const acc = mat(st.accent, 0.4, 0.2)
  let body: React.ReactNode = null
  if (st.form === 'tower') body = <>
    <Tower p={[-0.25, base, -0.25]} s={[0.85, H, 0.85]} style={st.facade} floors={f} tint={st.glass} />
    <Balconies x={-0.25} z={-0.25} w={0.85} d={0.85} floors={f} base={base} color={st.accent} />
    <B p={[-0.25, base + H + 0.06, -0.25]} s={[0.75, 0.12, 0.75]} m={acc} />
  </>
  if (st.form === 'twin') body = <>
    {[[-0.45, f], [0.45, f - 6]].map(([x, ff]) => <group key={x}>
      <Tower p={[x, base, -0.3]} s={[0.65, ff * FL, 0.65]} style={st.facade} floors={ff} tint={st.glass} />
      <Balconies x={x} z={-0.3} w={0.65} d={0.65} floors={ff} base={base} color={st.accent} />
      <B p={[x, base + ff * FL + 0.05, -0.3]} s={[0.6, 0.1, 0.6]} m={acc} />
    </group>)}
  </>
  if (st.form === 'twist') body = <>{[...Array(f)].map((_, i) => (
    <B key={i} p={[-0.2, base + i * FL + FL / 2, -0.2]} r={[0, i * 0.06, 0]} s={[0.9, FL * 0.82, 0.55]} m={mat(i % 2 ? st.glass : st.accent, 0.2, 0.3)} />
  ))}<Cyl p={[-0.2, base + H / 2, -0.2]} r={0.2} h={H} m={mat('#e9e9e4')} /></>
  if (st.form === 'round') body = <>
    <Cyl p={[-0.2, base + H / 2, -0.2]} r={0.48} h={H} m={mat(st.glass, 0.15, 0.4)} seg={32} />
    {[...Array(Math.floor(f / 2))].map((_, i) => <Cyl key={i} p={[-0.2, base + (i + 1) * FL * 2, -0.2]} r={0.54} h={0.03} m={acc} seg={32} />)}
    <Cyl p={[-0.2, base + H + 0.1, -0.2]} r={0.3} h={0.2} m={acc} seg={24} />
  </>
  if (st.form === 'stack') body = <>{[...Array(7)].map((_, i) => (
    <Tower key={i} p={[Math.sin(i * 2.1) * 0.25, base + i * FL * 2.2, Math.cos(i * 2.1) * 0.2 - 0.2]} s={[i % 2 ? 1.3 : 0.45, FL * 2.1, i % 2 ? 0.45 : 1.3]} style={st.facade} floors={2} tint={i % 3 ? st.glass : '#ffffff'} cap="#7fb069" />
  ))}</>
  if (st.form === 'sail') body = <>{[...Array(8)].map((_, i) => (
    <Tower key={i} p={[-0.2, base + i * H / 8, -0.35 + i * 0.03]} s={[0.95, H / 8, 0.95 - i * 0.09]} style={st.facade} floors={f / 8} tint={st.glass} cap={st.accent} />
  ))}<B p={[0.29, base + H / 2, -0.35]} s={[0.05, H, 0.98]} m={acc} /></>
  if (st.form === 'villas') body = <>{[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.15]].map(([x, z], i) => <group key={i}>
    <Tower p={[x, 0.04, z]} s={[0.7, 0.75, 0.5]} style="warm" floors={3} tint={st.glass} cap={st.accent} />
    <B p={[x, 0.85, z]} s={[0.8, 0.04, 0.6]} m={acc} />
  </group>)}</>
  if (st.form === 'stepped') body = <>{[...Array(5)].map((_, i) => (
    <group key={i}>
      <Tower p={[-0.25, base, -0.75 + i * 0.22]} s={[1.3, (f - i * 3) * FL, 0.24]} style={st.facade} floors={f - i * 3} tint={st.glass} />
      <B p={[-0.25, base + (f - i * 3) * FL + 0.03, -0.75 + i * 0.22]} s={[1.3, 0.05, 0.24]} m={mat('#7fb069')} />
    </group>
  ))}</>
  if (st.form === 'slim') body = <>
    <Tower p={[0, base, -0.2]} s={[0.55, H, 0.55]} style={st.facade} floors={f} tint={st.glass} />
    <B p={[0, base + H + 0.2, -0.2]} s={[0.4, 0.4, 0.4]} m={glow('#fff2c8', 0.3)} />
    <Cyl p={[0, base + H + 0.75, -0.2]} r={0.015} h={0.7} m={acc} seg={6} />
  </>
  if (st.form === 'curve') body = <>
    <mesh position={[0.3, base + H / 2, 0.3]} castShadow receiveShadow>
      <cylinderGeometry args={[1.05, 1.05, H, 32, 1, false, Math.PI, Math.PI / 2]} />
      <meshStandardMaterial color={st.glass} roughness={0.15} metalness={0.35} side={THREE.DoubleSide} />
    </mesh>
    {[...Array(Math.floor(f / 2))].map((_, i) => (
      <mesh key={i} position={[0.3, base + (i + 1) * FL * 2, 0.3]} material={acc}>
        <cylinderGeometry args={[1.1, 1.1, 0.025, 32, 1, false, Math.PI, Math.PI / 2]} />
      </mesh>
    ))}
  </>
  return (
    <group>
      <Plaza w={2} d={2} color="#e8e2d4" />
      <B p={[0, 0.15, 0]} s={[1.7, 0.22, 1.7]} m={mat('#efe9dd', 0.7)} />
      <B p={[0, 0.27, 0]} s={[1.6, 0.02, 1.6]} m={mat('#8fbf6f', 0.9)} />
      <Pool p={[0.45, 0.27, 0.5]} w={0.7} d={0.35} />
      {body}
      <Tree p={[-0.7, 0.28, 0.65]} s={0.8} kind={4} />
      <Tree p={[0.75, 0.28, -0.7]} s={0.7} kind={2} />
    </group>
  )
}

/* ======================================================================== TERRACE */
interface TerraceP { name: string; units: number; storeys: number; roof: 'hip' | 'gable' | 'flat' | 'mansard' | 'saw'; colors: string[]; roofColor: string; balcony: boolean }
export const TERRACE_STYLES: TerraceP[] = [
  { name: 'Sunset Row', units: 3, storeys: 2, roof: 'hip', colors: ['#f4a261', '#a8dadc', '#ffd6a5'], roofColor: '#b4533f', balcony: false },
  { name: 'Peranakan Pastels', units: 4, storeys: 2, roof: 'gable', colors: ['#ffafcc', '#bde0fe', '#caffbf', '#ffd6a5'], roofColor: '#9c3b2c', balcony: true },
  { name: 'Modern Flat Roof', units: 3, storeys: 3, roof: 'flat', colors: ['#f1f1ee', '#e0e0da', '#f7f3ea'], roofColor: '#3a3f47', balcony: true },
  { name: 'Mansard Classic', units: 3, storeys: 2, roof: 'mansard', colors: ['#f6efe2', '#efe4d0', '#f6efe2'], roofColor: '#4a5568', balcony: false },
  { name: 'Sawtooth Lofts', units: 4, storeys: 2, roof: 'saw', colors: ['#e9edc9', '#ccd5ae', '#fefae0', '#faedcd'], roofColor: '#6c757d', balcony: false },
  { name: 'Black & White', units: 3, storeys: 2, roof: 'hip', colors: ['#ffffff', '#ffffff', '#ffffff'], roofColor: '#2b2b2b', balcony: true },
  { name: 'Coastal Blues', units: 4, storeys: 2, roof: 'gable', colors: ['#cde7f0', '#ffffff', '#a9d6e5', '#ffffff'], roofColor: '#264653', balcony: false },
  { name: 'Brick Townhouse', units: 3, storeys: 3, roof: 'gable', colors: ['#c8735a', '#b5644d', '#c8735a'], roofColor: '#5a3d31', balcony: true },
  { name: 'Candy Stripe', units: 4, storeys: 2, roof: 'flat', colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'], roofColor: '#ffffff', balcony: false },
  { name: 'Eco Green Roof', units: 3, storeys: 2, roof: 'flat', colors: ['#eae2b7', '#fcbf49', '#eae2b7'], roofColor: '#6a994e', balcony: true },
]

export function TerraceStyled({ w, v = 0, color }: BProps & { v?: number }) {
  const st = TERRACE_STYLES[v % 10]
  const n = st.units, uw = (w - 0.2) / n, H = st.storeys * FL, D = 0.5
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, 0.94]} m={mat('#9cc77a', 0.95)} />
      {[...Array(n)].map((_, i) => {
        const x = -w / 2 + 0.1 + uw * (i + 0.5)
        const c = i === 0 && color ? color : st.colors[i % st.colors.length]
        return (
          <group key={i} position={[x, 0, -0.08]}>
            <Tower p={[0, 0.04, 0]} s={[uw - 0.03, H, D]} style="warm" floors={st.storeys} tint={c} cap={st.roofColor} />
            {st.roof === 'hip' && <Hip p={[0, 0.04 + H, 0]} w={uw + 0.04} d={D + 0.12} h={0.22} color={st.roofColor} />}
            {st.roof === 'gable' && <Gable p={[0, 0.04 + H, 0]} w={D + 0.12} d={uw} h={0.22} color={st.roofColor} r={Math.PI / 2} />}
            {st.roof === 'mansard' && <>
              <B p={[0, 0.04 + H + 0.09, 0]} s={[uw - 0.04, 0.18, D - 0.06]} m={mat(st.roofColor, 0.7)} />
              <B p={[0, 0.04 + H + 0.12, D / 2 - 0.04]} s={[0.07, 0.08, 0.03]} m={mat('#fff')} />
            </>}
            {st.roof === 'saw' && <Gable p={[0, 0.04 + H, 0]} w={D} d={uw - 0.04} h={0.2} color={st.roofColor} r={Math.PI / 2 + 0.3} />}
            {st.roof === 'flat' && <B p={[0, 0.04 + H + 0.02, 0]} s={[uw - 0.01, 0.04, D + 0.02]} m={mat(st.roofColor, 0.8)} />}
            {/* door, step, gate */}
            <B p={[0, 0.04 + 0.1, D / 2 + 0.005]} s={[0.09, 0.19, 0.01]} m={mat('#5b3a29')} />
            {st.balcony && <B p={[0, 0.04 + FL + 0.02, D / 2 + 0.04]} s={[uw - 0.08, 0.02, 0.08]} m={mat('#ffffff')} />}
            {st.balcony && <B p={[0, 0.04 + FL + 0.07, D / 2 + 0.08]} s={[uw - 0.08, 0.08, 0.005]} m={mat('#ffffff', 0.4, 0, { transparent: true, opacity: 0.6 })} />}
            <B p={[0, 0.07, D / 2 + 0.2]} s={[uw - 0.06, 0.06, 0.015]} m={mat('#ffffff')} />
            <B p={[uw * 0.25, 0.06, D / 2 + 0.1]} s={[0.12, 0.04, 0.16]} m={mat('#8a8f99')} />
          </group>
        )
      })}
      <Tree p={[w / 2 - 0.12, 0, 0.36]} s={0.7} kind={4} />
    </group>
  )
}

/* ======================================================================== POLYCLINIC */
interface ClinicP { name: string; form: 'box' | 'L' | 'round' | 'twostep' | 'pavilion'; storeys: number; tint: string; accent: string }
export const CLINIC_STYLES: ClinicP[] = [
  { name: 'Teal Box', form: 'box', storeys: 3, tint: '#f5fbfa', accent: '#2ec4b6' },
  { name: 'Corner Care', form: 'L', storeys: 3, tint: '#fff8f2', accent: '#f4a261' },
  { name: 'Round Wellness', form: 'round', storeys: 3, tint: '#f3f8ff', accent: '#4ea8de' },
  { name: 'Step Clinic', form: 'twostep', storeys: 4, tint: '#ffffff', accent: '#e63946' },
  { name: 'Garden Pavilion', form: 'pavilion', storeys: 1, tint: '#fbfff5', accent: '#52b788' },
  { name: 'Lavender Health', form: 'box', storeys: 4, tint: '#faf7ff', accent: '#8e7dbe' },
  { name: 'Sunny Family', form: 'L', storeys: 2, tint: '#fffbea', accent: '#f9c74f' },
  { name: 'Clinic Drum', form: 'round', storeys: 4, tint: '#ffffff', accent: '#e76f51' },
  { name: 'Navy Medical', form: 'twostep', storeys: 3, tint: '#f1f5f9', accent: '#1d3557' },
  { name: 'Wooden Pavilion', form: 'pavilion', storeys: 1, tint: '#fff4e6', accent: '#a0714f' },
]

export function ClinicStyled({ v = 0, color }: BProps & { v?: number }) {
  const st = { ...CLINIC_STYLES[v % 10], ...(color ? { accent: color } : {}) }
  const H = st.storeys * FL
  const acc = mat(st.accent, 0.5)
  const cross = (p: [number, number, number], s = 0.16) => <group position={p}>
    <B p={[0, 0, 0]} s={[s, s * 0.3, 0.02]} m={glow('#ff3b3b', 1.1)} /><B p={[0, 0, 0]} s={[s * 0.3, s, 0.02]} m={glow('#ff3b3b', 1.1)} />
  </group>
  return (
    <group>
      <Plaza w={1} d={1} color="#d6d9d4" />
      {st.form === 'box' && <>
        <Tower p={[0, 0.04, -0.1]} s={[0.78, H, 0.6]} style="white" floors={st.storeys} tint={st.tint} />
        <B p={[0, 0.04 + H + 0.03, -0.1]} s={[0.82, 0.06, 0.64]} m={acc} />
        <B p={[-0.25, 0.04 + H / 2, 0.205]} s={[0.12, H, 0.02]} m={acc} />
      </>}
      {st.form === 'L' && <>
        <Tower p={[-0.15, 0.04, -0.2]} s={[0.65, H, 0.45]} style="white" floors={st.storeys} tint={st.tint} />
        <Tower p={[0.24, 0.04, 0.0]} s={[0.36, H - FL, 0.75]} style="white" floors={st.storeys - 1} tint={st.tint} />
        <B p={[-0.15, 0.04 + H + 0.03, -0.2]} s={[0.69, 0.06, 0.49]} m={acc} />
        <B p={[0.24, 0.04 + H - FL + 0.03, 0]} s={[0.4, 0.06, 0.79]} m={acc} />
      </>}
      {st.form === 'round' && <>
        <Cyl p={[0, 0.04 + H / 2, -0.05]} r={0.38} h={H} m={mat(st.tint, 0.5)} seg={32} />
        {[...Array(st.storeys)].map((_, i) => <Cyl key={i} p={[0, 0.04 + i * FL + FL * 0.55, -0.05]} r={0.385} h={FL * 0.4} m={mat('#5f8aa3', 0.15, 0.3)} seg={32} />)}
        <Cyl p={[0, 0.04 + H + 0.03, -0.05]} r={0.42} h={0.06} m={acc} seg={32} />
      </>}
      {st.form === 'twostep' && <>
        <Tower p={[0, 0.04, -0.12]} s={[0.8, FL * 2, 0.62]} style="white" floors={2} tint={st.tint} />
        <Tower p={[-0.12, 0.04 + FL * 2, -0.2]} s={[0.55, H - FL * 2, 0.45]} style="white" floors={st.storeys - 2} tint={st.tint} />
        <B p={[0.25, 0.04 + FL * 2 + 0.02, 0]} s={[0.28, 0.04, 0.5]} m={mat('#7fb069')} />
        <B p={[-0.12, 0.04 + H + 0.03, -0.2]} s={[0.59, 0.06, 0.49]} m={acc} />
      </>}
      {st.form === 'pavilion' && <>
        <Tower p={[0, 0.04, -0.05]} s={[0.75, FL, 0.6]} style="shop" floors={1} tint={st.tint} />
        <mesh position={[0, 0.04 + FL + 0.12, -0.05]} rotation={[0, Math.PI / 4, 0]} castShadow material={acc}><coneGeometry args={[0.62, 0.26, 4]} /></mesh>
      </>}
      {cross([st.form === 'L' ? -0.15 : 0, 0.04 + Math.max(FL, H - 0.15), st.form === 'round' ? 0.34 : st.form === 'L' ? 0.04 : 0.21])}
      <B p={[0.12, 0.2, 0.34]} s={[0.4, 0.03, 0.18]} m={acc} />
      {[-0.06, 0.3].map((x) => <B key={x} p={[x, 0.1, 0.42]} s={[0.02, 0.18, 0.02]} m={mat('#ffffff')} />)}
      <Tree p={[-0.36, 0.04, 0.36]} s={0.6} kind={1} />
    </group>
  )
}

/* ======================================================================== SCHOOL */
interface SchoolP { name: string; layout: 'U' | 'L' | 'courtyard' | 'campus' | 'linear' | 'modern'; tint: string; roof: string; field: 'track' | 'football' | 'courts'; tower: boolean; storeys: number }
export const SCHOOL_STYLES: SchoolP[] = [
  { name: 'Red-Roof Primary', layout: 'U', tint: '#ffe8c2', roof: '#c0504d', field: 'track', tower: true, storeys: 3 },
  { name: 'Blue Secondary', layout: 'L', tint: '#e8f1ff', roof: '#2b6cb0', field: 'football', tower: false, storeys: 4 },
  { name: 'Courtyard Academy', layout: 'courtyard', tint: '#fff4e0', roof: '#8d5b3e', field: 'courts', tower: true, storeys: 3 },
  { name: 'Garden Campus', layout: 'campus', tint: '#f2fff0', roof: '#4f772d', field: 'track', tower: false, storeys: 2 },
  { name: 'Linear High', layout: 'linear', tint: '#f7f7f2', roof: '#e76f51', field: 'football', tower: false, storeys: 4 },
  { name: 'Modern Glass', layout: 'modern', tint: '#dff3f7', roof: '#264653', field: 'courts', tower: false, storeys: 4 },
  { name: 'Sunflower Kindy', layout: 'campus', tint: '#fff6cc', roof: '#f4a261', field: 'courts', tower: false, storeys: 1 },
  { name: 'Heritage Mission', layout: 'U', tint: '#ffffff', roof: '#7a2e2e', field: 'football', tower: true, storeys: 2 },
  { name: 'Sports School', layout: 'L', tint: '#f0f0f0', roof: '#e63946', field: 'track', tower: false, storeys: 3 },
  { name: 'Purple Junior College', layout: 'modern', tint: '#f4efff', roof: '#6b4fd8', field: 'track', tower: true, storeys: 5 },
]

export function SchoolStyled({ v = 0, color }: BProps & { v?: number }) {
  const st = { ...SCHOOL_STYLES[v % 10], ...(color ? { roof: color } : {}) }
  const H = st.storeys * FL
  const roof = mat(st.roof, 0.7)
  const style: FacadeStyle = st.layout === 'modern' ? 'glass' : 'warm'
  const blocks: [number, number, number, number, number?][] = { // x, z, w, d, storey delta
    U: [[-0.75, -0.65, 1.3, 0.45], [-1.2, 0.15, 0.45, 1.1], [-0.3, 0.2, 0.4, 0.8, -1]],
    L: [[-0.7, -0.65, 1.5, 0.45], [-1.2, 0.2, 0.45, 1.2]],
    courtyard: [[-0.75, -0.7, 1.4, 0.4], [-0.75, 0.7, 1.4, 0.4, -1], [-1.25, 0, 0.4, 1.0], [-0.25, 0, 0.4, 1.0, -1]],
    campus: [[-1.05, -0.55, 0.7, 0.6], [-0.3, -0.6, 0.6, 0.5, -1], [-1.0, 0.45, 0.8, 0.6]],
    linear: [[-0.25, -0.72, 2.5, 0.42]],
    modern: [[-0.8, -0.35, 1.2, 1.1]],
  }[st.layout] as [number, number, number, number, number?][]
  const fx = st.layout === 'linear' ? 0 : 0.65, fz = st.layout === 'linear' ? 0.3 : 0.2
  const fw = st.layout === 'linear' ? 2.4 : 1.4, fd = st.layout === 'linear' ? 1.0 : 1.3
  return (
    <group>
      <Plaza w={3} d={2} color="#e3dccb" />
      {st.field === 'track' && <>
        <B p={[fx, 0.05, fz]} s={[fw, 0.02, fd]} m={mat('#c4553f', 0.9)} round={0.01} />
        <B p={[fx, 0.062, fz]} s={[fw - 0.2, 0.02, fd - 0.2]} m={mat('#6fae55', 0.95)} />
      </>}
      {st.field === 'football' && <>
        <B p={[fx, 0.05, fz]} s={[fw, 0.02, fd]} m={mat('#5aad48', 0.95)} />
        <B p={[fx, 0.063, fz]} s={[0.02, 0.005, fd - 0.1]} m={mat('#ffffff')} />
        {[-1, 1].map((s) => <B key={s} p={[fx + s * (fw / 2 - 0.05), 0.1, fz]} s={[0.02, 0.08, 0.25]} m={mat('#ffffff')} />)}
      </>}
      {st.field === 'courts' && [0, 1].map((i) => <B key={i} p={[fx - fw / 4 + i * fw / 2, 0.05, fz]} s={[fw / 2 - 0.08, 0.02, fd - 0.1]} m={mat(i ? '#3d7ea6' : '#c4553f', 0.85)} />)}
      {blocks.map(([x, z, w, d, ds = 0], i) => {
        const fl = Math.max(1, st.storeys + ds), h = fl * FL
        return (
          <group key={i}>
            <Tower p={[x, 0.04, z]} s={[w, h, d]} style={style} floors={fl} tint={st.tint} />
            {st.layout === 'modern' || st.layout === 'linear'
              ? <B p={[x, 0.04 + h + 0.04, z]} s={[w + 0.06, 0.08, d + 0.06]} m={roof} />
              : <Gable p={[x, 0.04 + h, z]} w={Math.min(w, d) + 0.08} d={Math.max(w, d) + 0.04} h={0.22} color={st.roof} r={w > d ? Math.PI / 2 : 0} />}
          </group>
        )
      })}
      {st.tower && <>
        <Tower p={[-0.15, 0.04, -0.68]} s={[0.25, H + 0.5, 0.25]} style="warm" floors={st.storeys + 2} tint={st.tint} />
        <mesh position={[-0.15, 0.04 + H + 0.65, -0.68]} castShadow material={roof}><coneGeometry args={[0.2, 0.3, 4]} /></mesh>
        <Cyl p={[-0.15, 0.04 + H + 0.32, -0.54]} r={0.07} h={0.01} m={mat('#ffffff')} rot={[Math.PI / 2, 0, 0]} />
      </>}
      <Label text="SCHOOL" p={[blocks[0][0], 0.04 + Math.max(FL, H - 0.15), blocks[0][1] + blocks[0][3] / 2 + 0.02]} w={0.55} size={0.08} bg={st.roof} />
      <Cyl p={[0.2, 0.45, 0.85]} r={0.01} h={0.9} m={mat('#dddddd', 0.3, 0.8)} seg={6} />
      <B p={[0.3, 0.84, 0.85]} s={[0.18, 0.11, 0.01]} m={mat('#e63946')} />
      <Tree p={[1.35, 0.04, -0.85]} s={0.9} kind={0} />
      <Tree p={[-1.35, 0.04, 0.85]} s={0.8} kind={3} />
    </group>
  )
}

export const STYLE_SETS: Record<string, { name: string }[]> = {
  hdb: HDB_STYLES, condo: CONDO_STYLES, terrace: TERRACE_STYLES, clinic: CLINIC_STYLES, school: SCHOOL_STYLES,
}
