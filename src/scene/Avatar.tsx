import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GRID, getDef, isRoad, tilesOf } from '../game/catalog'
import { makeIsland } from '../game/island'
import { useGame } from '../game/store'
import { clock } from './clock'
import { deckHeight } from './Roads'

const EYE = 0.155 // ≈1.65 m
const mats = {
  skin: new THREE.MeshStandardMaterial({ color: '#d9a066', roughness: 0.55 }),
  hair: new THREE.MeshStandardMaterial({ color: '#2b2118', roughness: 0.85 }),
  shirt: new THREE.MeshStandardMaterial({ color: '#ff7a59', roughness: 0.7 }),
  collar: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.75 }),
  pants: new THREE.MeshStandardMaterial({ color: '#2f3e4e', roughness: 0.8 }),
  shoe: new THREE.MeshStandardMaterial({ color: '#f8f8f8', roughness: 0.5 }),
  eye: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.3 }),
}
const g = {
  thigh: new THREE.CapsuleGeometry(0.0095, 0.03, 4, 10).translate(0, -0.02, 0),
  shin: new THREE.CapsuleGeometry(0.008, 0.03, 4, 10).translate(0, -0.02, 0),
  shoe: new THREE.CapsuleGeometry(0.007, 0.014, 4, 8).rotateX(Math.PI / 2).scale(1.15, 0.8, 1),
  upperArm: new THREE.CapsuleGeometry(0.0068, 0.022, 4, 8).translate(0, -0.015, 0),
  forearm: new THREE.CapsuleGeometry(0.006, 0.02, 4, 8).translate(0, -0.014, 0),
  hand: new THREE.SphereGeometry(0.0065, 10, 8),
  torso: new THREE.CapsuleGeometry(0.019, 0.028, 6, 14).scale(1.2, 1, 0.78),
  hips: new THREE.CapsuleGeometry(0.016, 0.006, 4, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.85),
  neck: new THREE.CylinderGeometry(0.006, 0.007, 0.01, 10),
  head: new THREE.SphereGeometry(0.0135, 20, 16).scale(0.95, 1.08, 1),
  hair: new THREE.SphereGeometry(0.0143, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58).scale(0.97, 1.05, 1.03),
  eye: new THREE.SphereGeometry(0.0018, 8, 6),
  collar: new THREE.TorusGeometry(0.009, 0.003, 6, 16).rotateX(Math.PI / 2),
}

/** A two-segment limb: pivot at hip/shoulder, a "knee" joint halfway down. */
function Limb({ refObj, pos, upper, lower, foot }: { refObj: React.RefObject<THREE.Group | null>; pos: [number, number, number]; upper: THREE.BufferGeometry; lower: THREE.BufferGeometry; foot?: boolean }) {
  const m = foot ? mats.pants : mats.shirt
  return (
    <group ref={refObj} position={pos}>
      <mesh geometry={upper} material={m} castShadow />
      <group position={[0, foot ? -0.04 : -0.03, 0]} name="knee">
        <mesh geometry={lower} material={foot ? m : mats.skin} castShadow />
        {foot
          ? <mesh geometry={g.shoe} material={mats.shoe} position={[0, -0.043, 0.005]} castShadow />
          : <mesh geometry={g.hand} material={mats.skin} position={[0, -0.03, 0]} castShadow />}
      </group>
    </group>
  )
}

/** Creator mode: walk your city at true human scale. WASD/arrows move, drag looks around (up too), wheel zooms, V toggles first person. */
export function Avatar() {
  const placed = useGame((s) => s.placed)
  const customs = useGame((s) => s.customs)
  const seed = useGame((s) => s.islandSeed)
  const { camera, gl } = useThree()
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null)
  const keys = useRef<Record<string, boolean>>({})
  const yaw = useRef(0), pitch = useRef(0.25), zoom = useRef(0.75), firstPerson = useRef(false)
  const walkT = useRef(0)

  const { blocked, deck, isl, roadTiles } = useMemo(() => {
    const blocked = new Set<string>(), kinds = new Map<string, string>()
    for (const p of placed) {
      const def = getDef(p.defId, customs)
      if (!def) continue
      if (isRoad(def.id)) kinds.set(`${p.x},${p.z}`, def.id)
      else if (!def.walkable) for (const [x, z] of tilesOf(p, def)) blocked.add(`${x},${z}`)
    }
    return { blocked, deck: deckHeight(kinds, GRID), isl: makeIsland(seed), roadTiles: kinds }
  }, [placed, customs, seed])

  const pos = useRef<THREE.Vector3 | null>(null)
  if (!pos.current) {
    const road = placed.find((p) => p.defId === 'road' || p.defId === 'avenue')
    // stand on the pavement, not in the traffic lane
    const alongX = road && placed.some((q) => isRoad(q.defId) && q.z === road.z && Math.abs(q.x - road.x) === 1)
    pos.current = road
      ? new THREE.Vector3(road.x + 0.5 - GRID / 2 + (alongX ? 0 : 0.42), 0, road.z + 0.5 - GRID / 2 + (alongX ? 0.42 : 0))
      : new THREE.Vector3(0, 0, 0)
    const xs = placed.map((p) => p.x - GRID / 2), zs = placed.map((p) => p.z - GRID / 2)
    const cx = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0, cz = zs.length ? zs.reduce((a, b) => a + b, 0) / zs.length : 0
    yaw.current = Math.atan2(-(cx - pos.current.x), -(cz - pos.current.z))
  }

  useEffect(() => {
    clock.t = 0.4
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      keys.current[e.key.toLowerCase()] = true
      if (e.key === 'Escape') useGame.getState().setPhase('build')
      if (e.key === 'v' || e.key === 'V') firstPerson.current = !firstPerson.current
    }
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false }
    let dragging = false
    const pd = () => { dragging = true }
    const pu = () => { dragging = false }
    const pm = (e: PointerEvent) => {
      if (!dragging) return
      yaw.current -= e.movementX * 0.005
      // positive = looking down, negative = looking up at the towers
      pitch.current = THREE.MathUtils.clamp(pitch.current + e.movementY * 0.004, -1.35, 1.35)
    }
    const wheel = (e: WheelEvent) => { zoom.current = THREE.MathUtils.clamp(zoom.current + e.deltaY * 0.0012, 0.3, 4) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    gl.domElement.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu); window.addEventListener('pointermove', pm)
    gl.domElement.addEventListener('wheel', wheel, { passive: true })
    const cam = camera as THREE.PerspectiveCamera
    const near = cam.near
    cam.near = 0.01; cam.updateProjectionMatrix()
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      gl.domElement.removeEventListener('pointerdown', pd); window.removeEventListener('pointerup', pu); window.removeEventListener('pointermove', pm)
      gl.domElement.removeEventListener('wheel', wheel)
      cam.near = near; cam.updateProjectionMatrix()
    }
  }, [gl, camera])

  const free = (x: number, z: number) => {
    const tx = Math.floor(x + GRID / 2), tz = Math.floor(z + GRID / 2)
    if (blocked.has(`${tx},${tz}`)) return false
    return isl.land(x, z) || roadTiles.get(`${tx},${tz}`) === 'bridge'
  }

  const v = useMemo(() => ({ dir: new THREE.Vector3(), head: new THREE.Vector3(), cam: new THREE.Vector3(), look: new THREE.Vector3() }), [])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const k = keys.current, p = pos.current!
    const f = (k['w'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0)
    const r = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0)
    const run = !!k['shift']
    const speed = (run ? 0.75 : 0.32) * dt
    const fx = -Math.sin(yaw.current), fz = -Math.cos(yaw.current)
    let mx = fx * f - fz * r, mz = fz * f + fx * r
    const moving = f !== 0 || r !== 0
    if (moving) {
      const len = Math.hypot(mx, mz)
      mx = (mx / len) * speed; mz = (mz / len) * speed
      if (free(p.x + Math.sign(mx) * 0.04 + mx, p.z)) p.x += mx
      if (free(p.x, p.z + Math.sign(mz) * 0.04 + mz)) p.z += mz
      walkT.current += speed * (run ? 55 : 75)
      if (root.current) {
        const d = Math.atan2(mx, mz) - root.current.rotation.y
        root.current.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * 0.25
      }
    }
    p.y = THREE.MathUtils.lerp(p.y, deck(p.x, p.z), 0.3)
    // gait: hips swing, knees bend on the back-swing, arms counter-swing
    const s = moving ? Math.sin(walkT.current) * (run ? 0.85 : 0.55) : 0
    const bend = (a: number) => Math.max(0, -a) * 1.2 + (moving ? 0.1 : 0)
    if (legL.current && legR.current && armL.current && armR.current) {
      const knee = (o: THREE.Group) => o.getObjectByName('knee')!
      legL.current.rotation.x = s; legR.current.rotation.x = -s
      knee(legL.current).rotation.x = bend(s); knee(legR.current).rotation.x = bend(-s)
      armL.current.rotation.x = -s * 0.8; armR.current.rotation.x = s * 0.8
      knee(armL.current).rotation.x = knee(armR.current).rotation.x = -0.25 - (run ? 0.9 : 0)
    }
    if (body.current) body.current.position.y = moving ? Math.abs(Math.cos(walkT.current)) * 0.003 : 0
    root.current?.position.copy(p)

    // camera orbits behind the head; looking up lowers it toward the ground and tilts the view skyward
    const fp = firstPerson.current
    if (body.current) body.current.visible = !fp
    v.dir.set(fx * Math.cos(pitch.current), -Math.sin(pitch.current), fz * Math.cos(pitch.current))
    v.head.set(p.x, p.y + EYE, p.z)
    if (fp) v.cam.copy(v.head).addScaledVector(v.dir, 0.01)
    else {
      v.cam.copy(v.head).addScaledVector(v.dir, -zoom.current)
      v.cam.y = Math.max(p.y + 0.03, v.cam.y)
    }
    camera.position.lerp(v.cam, fp ? 0.5 : 0.25)
    v.look.copy(camera.position).add(v.dir)
    camera.lookAt(v.look)
  })

  return (
    <group ref={root}>
      <group ref={body}>
        <Limb refObj={legL} pos={[-0.0105, 0.084, 0]} upper={g.thigh} lower={g.shin} foot />
        <Limb refObj={legR} pos={[0.0105, 0.084, 0]} upper={g.thigh} lower={g.shin} foot />
        <mesh geometry={g.hips} material={mats.pants} position={[0, 0.088, 0]} castShadow />
        <mesh geometry={g.torso} material={mats.shirt} position={[0, 0.11, 0]} castShadow />
        <mesh geometry={g.collar} material={mats.collar} position={[0, 0.131, 0]} />
        <Limb refObj={armL} pos={[-0.027, 0.126, 0]} upper={g.upperArm} lower={g.forearm} />
        <Limb refObj={armR} pos={[0.027, 0.126, 0]} upper={g.upperArm} lower={g.forearm} />
        <mesh geometry={g.neck} material={mats.skin} position={[0, 0.136, 0]} />
        <group position={[0, 0.151, 0]}>
          <mesh geometry={g.head} material={mats.skin} castShadow />
          <mesh geometry={g.hair} material={mats.hair} position={[0, 0.002, -0.001]} rotation={[-0.25, 0, 0]} />
          {[-1, 1].map((x) => <mesh key={x} geometry={g.eye} material={mats.eye} position={[x * 0.005, 0.001, 0.0125]} />)}
        </group>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.008, 0.016, 4]} /><meshStandardMaterial color="#2ec4b6" emissive="#2ec4b6" emissiveIntensity={2} toneMapped={false} /></mesh>
      </group>
    </group>
  )
}
