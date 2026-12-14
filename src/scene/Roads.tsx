import * as THREE from 'three'
import { B, Cyl, Tree, mat } from './kit'
import { streetLightMat } from './buildings/Infra'

/** neighbour mask bits: 1=+x 2=-x 4=+z 8=-z ; dirs gives each bit's direction */
const DIRS: [number, number, number][] = [[1, 1, 0], [2, -1, 0], [4, 0, 1], [8, 0, -1]]
export const HIGHWAY_H = 0.62
export const BRIDGE_H = 0.14

type Kind = 'road' | 'avenue' | 'highway' | 'bridge'
const WIDTH: Record<Kind, number> = { road: 0.74, avenue: 0.9, highway: 0.84, bridge: 0.74 }

function bits(mask: number) { return DIRS.filter(([b]) => mask & b) }

/** Quarter ring lying flat, centred on a tile corner. */
function Arc({ cx, cz, r0, r1, start, m, y }: { cx: number; cz: number; r0: number; r1: number; start: number; m: THREE.Material; y: number }) {
  return (
    <mesh position={[cx, y, cz]} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow>
      <ringGeometry args={[Math.max(0.0001, r0), r1, 20, 1, start, Math.PI / 2]} />
    </mesh>
  )
}

/** Deck surface for one tile: straight pieces, curved corners and junction pads. */
function Deck({ mask, kind, y }: { mask: number; kind: Kind; y: number }) {
  const asphalt = mat(kind === 'highway' ? '#43474f' : '#4a4f57', 0.92)
  const curb = mat(kind === 'bridge' ? '#d9d4ca' : '#cfcac0', 0.9)
  const line = mat('#f6f1e1', 0.6)
  const yellow = mat('#f2c14e', 0.6)
  const W = WIDTH[kind]
  const half = W / 2
  const n = bits(mask)
  const corner = n.length === 2 && n[0][1] !== -n[1][1] && n[0][2] !== -n[1][2]
  if (corner) {
    // curve between the two connected sides
    const sx = n.find((d) => d[1])![1], sz = n.find((d) => d[2])![2]
    const cx = sx * 0.5, cz = sz * 0.5
    // ring angle measured in the rotated plane: x -> x, plane-y -> -z
    const ang = Math.atan2(-(-sz), -sx) // direction from corner back toward tile centre
    const start = ang - Math.PI / 4
    return (
      <group>
        <Arc cx={cx} cz={cz} r0={0.5 - half} r1={0.5 + half} start={start} m={asphalt} y={y + 0.03} />
        <Arc cx={cx} cz={cz} r0={0.5 + half} r1={0.5 + half + 0.1} start={start} m={curb} y={y + 0.05} />
        {0.5 - half - 0.1 > 0 && <Arc cx={cx} cz={cz} r0={0.5 - half - 0.1} r1={0.5 - half} start={start} m={curb} y={y + 0.05} />}
        {kind === 'avenue'
          ? <Arc cx={cx} cz={cz} r0={0.47} r1={0.53} start={start} m={mat('#7fb069')} y={y + 0.045} />
          : <Arc cx={cx} cz={cz} r0={0.49} r1={0.51} start={start} m={kind === 'highway' ? line : yellow} y={y + 0.034} />}
      </group>
    )
  }
  const ext = (sign: number, axis: 'x' | 'z') => n.some((d) => (axis === 'x' ? d[1] : d[2]) === sign)
  const parts: React.ReactNode[] = []
  // centre pad
  parts.push(<B key="c" p={[0, y + 0.015, 0]} s={[W, 0.03, W]} m={asphalt} />)
  for (const [, dx, dz] of n) parts.push(<B key={`a${dx}${dz}`} p={[dx * (0.5 + half) / 2, y + 0.015, dz * (0.5 + half) / 2]} s={dx ? [0.5 - half, 0.03, W] : [W, 0.03, 0.5 - half]} m={asphalt} />)
  // curbs: across open ends of the pad, and along both sides of every arm
  const curbs: [number, number, number, number][] = []
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const arm = n.some((d) => d[1] === dx && d[2] === dz)
    if (!arm) { if (dx) curbs.push([dx * (half + 0.05), 0, 0.1, W + 0.2]); else curbs.push([0, dz * (half + 0.05), W + 0.2, 0.1]); continue }
    const mid = (0.5 + half) / 2, len = 0.5 - half
    if (dx) { curbs.push([dx * mid, -(half + 0.05), len, 0.1]); curbs.push([dx * mid, half + 0.05, len, 0.1]) }
    else { curbs.push([-(half + 0.05), dz * mid, 0.1, len]); curbs.push([half + 0.05, dz * mid, 0.1, len]) }
  }
  curbs.forEach(([x, z, w, d], i) => parts.push(<B key={'k' + i} p={[x, y + 0.035, z]} s={[w, 0.05, d]} m={curb} />))
  // markings
  const straightX = ext(1, 'x') && ext(-1, 'x') && n.length === 2
  const straightZ = ext(1, 'z') && ext(-1, 'z') && n.length === 2
  if (kind === 'avenue' && (straightX || straightZ)) {
    parts.push(<B key="med" p={[0, y + 0.05, 0]} s={straightX ? [1, 0.06, 0.1] : [0.1, 0.06, 1]} m={mat('#7fb069', 0.9)} />)
    parts.push(<Tree key="t" p={[0, y + 0.05, 0]} s={0.8} kind={2} />)
    for (const o of [-0.22, 0.22]) parts.push(<B key={'l' + o} p={straightX ? [0, y + 0.032, o] : [o, y + 0.032, 0]} s={straightX ? [0.3, 0.004, 0.02] : [0.02, 0.004, 0.3]} m={line} />)
  } else if (straightX || straightZ || n.length === 1) {
    const alongX = straightX || (n.length === 1 && !!n[0][1])
    for (const o of [-0.3, 0, 0.3]) parts.push(<B key={'d' + o} p={alongX ? [o, y + 0.032, 0] : [0, y + 0.032, o]} s={alongX ? [0.14, 0.004, 0.025] : [0.025, 0.004, 0.14]} m={line} />)
  } else if (n.length >= 3) {
    for (const k of [-0.24, -0.12, 0, 0.12, 0.24]) parts.push(<B key={'z' + k} p={[k, y + 0.032, half - 0.08]} s={[0.06, 0.004, 0.12]} m={line} />)
    parts.push(<B key="box" p={[0, y + 0.032, 0]} s={[0.12, 0.004, 0.12]} m={yellow} />)
  }
  return <group>{parts}</group>
}

function Lamp({ p, y = 0 }: { p: [number, number]; y?: number }) {
  return (
    <group position={[p[0], y, p[1]]}>
      <Cyl p={[0, 0.17, 0]} r={0.008} h={0.34} m={mat('#5c636b', 0.5, 0.6)} seg={5} />
      <B p={[0, 0.34, 0]} s={[0.05, 0.016, 0.05]} m={streetLightMat} />
    </group>
  )
}

export function RoadTile({ mask, kind = 'road', hwMask = 0 }: { mask: number; kind?: Kind; hwMask?: number }) {
  const n = bits(mask)
  if (kind === 'highway') {
    // ramp: exactly one highway neighbour and a ground road on the opposite side
    const hw = bits(hwMask)
    const ground = n.filter((d) => !(hwMask & d[0]))
    const ramp = hw.length === 1 && ground.length >= 1 && ground.some((g) => g[1] === -hw[0][1] && g[2] === -hw[0][2])
    if (ramp) {
      const [, dx, dz] = hw[0]
      const slope = Math.atan2(HIGHWAY_H, 1)
      return (
        <group rotation={[0, Math.atan2(dx, dz), 0]}>
          <group position={[0, HIGHWAY_H / 2, 0]} rotation={[-slope, 0, 0]}>
            <B p={[0, 0, 0]} s={[WIDTH.highway, 0.06, Math.hypot(1, HIGHWAY_H)]} m={mat('#43474f', 0.92)} />
            {[-1, 1].map((s) => <B key={s} p={[s * (WIDTH.highway / 2 + 0.03), 0.05, 0]} s={[0.05, 0.08, Math.hypot(1, HIGHWAY_H)]} m={mat('#d8d4cb', 0.8)} />)}
          </group>
          <B p={[0, HIGHWAY_H / 4, 0.25]} s={[0.5, HIGHWAY_H / 2, 0.08]} m={mat('#cfcac2', 0.8)} />
        </group>
      )
    }
    return (
      <group>
        <Deck mask={hwMask} kind="highway" y={HIGHWAY_H - 0.05} />
        <B p={[0, HIGHWAY_H - 0.08, 0]} s={[WIDTH.highway + 0.1, 0.08, WIDTH.highway + 0.1]} m={mat('#cfcac2', 0.8)} />
        <Cyl p={[0, (HIGHWAY_H - 0.1) / 2, 0]} r={0.09} h={HIGHWAY_H - 0.1} m={mat('#d8d4cb', 0.8)} seg={12} />
        {/* the ground under the expressway stays a street if there are ground roads */}
        {n.some((d) => !(hwMask & d[0])) && <Deck mask={mask & ~hwMask} kind="road" y={0} />}
      </group>
    )
  }
  if (kind === 'bridge') {
    return (
      <group>
        <Deck mask={mask} kind="bridge" y={BRIDGE_H - 0.03} />
        <B p={[0, BRIDGE_H - 0.06, 0]} s={[0.96, 0.06, 0.96]} m={mat('#bfb8ab', 0.85)} />
        {[[-0.32, -0.32], [0.32, 0.32]].map(([x, z], i) => <Cyl key={i} p={[x, -0.15, z]} r={0.06} h={0.55} m={mat('#a8a196', 0.9)} seg={8} />)}
        {/* railings on open sides */}
        {DIRS.filter(([b]) => !(mask & b)).map(([b, dx, dz]) => (
          <B key={b} p={[dx * 0.47, BRIDGE_H + 0.06, dz * 0.47]} s={dx ? [0.03, 0.1, 0.96] : [0.96, 0.1, 0.03]} m={mat('#ffffff', 0.5)} />
        ))}
      </group>
    )
  }
  return (
    <group>
      <Deck mask={mask} kind={kind} y={0} />
      {kind === 'road' && n.length <= 2 && <Lamp p={[n.some((d) => d[1] === 1) && !n.some((d) => d[1] === -1) ? -0.45 : 0.45, n.some((d) => d[2] === 1) && !n.some((d) => d[2] === -1) ? -0.45 : 0.45]} />}
    </group>
  )
}

/** Height of the drivable surface at a world point: cars and people ride up ramps onto expressways and bridges. */
export function deckHeight(roads: Map<string, string>, GRID: number) {
  return (x: number, z: number) => {
    const tx = Math.floor(x + GRID / 2), tz = Math.floor(z + GRID / 2)
    const k = roads.get(`${tx},${tz}`)
    if (k === 'bridge') return BRIDGE_H
    if (k !== 'highway') return 0
    const hw = DIRS.filter(([, dx, dz]) => roads.get(`${tx + dx},${tz + dz}`) === 'highway')
    const ground = DIRS.filter(([, dx, dz]) => { const n = roads.get(`${tx + dx},${tz + dz}`); return n && n !== 'highway' })
    if (hw.length === 1 && ground.some(([, dx, dz]) => dx === -hw[0][1] && dz === -hw[0][2])) {
      const [, dx, dz] = hw[0]
      const lx = x + GRID / 2 - tx - 0.5, lz = z + GRID / 2 - tz - 0.5
      return HIGHWAY_H * THREE.MathUtils.clamp(0.5 + lx * dx + lz * dz, 0, 1)
    }
    return HIGHWAY_H
  }
}
