import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { GRID, centerOf, getDef, isRoad, type BuildingDef, type Placed } from '../game/catalog'
import { Crowd, type CrowdApi } from './Crowd'
import { deckHeight } from './Roads'
import { RoadGraph, type Tile } from '../game/paths'
import { liveScores, useGame } from '../game/store'
import { clock } from './clock'
import { NEEDS } from '../game/sim'

const W = (x: number) => x + 0.5 - GRID / 2
const MAX_PEOPLE = 1400

/** Lets the cinematic camera find a walking citizen to follow. */
export const crowdProbe = { pick: (): number => -1, pos: (_i: number): [number, number, number] | null => null }
const CARS = ['#e63946', '#f1faee', '#1d3557', '#ffb703', '#8ecae6', '#adb5bd', '#2a9d8f']

type B = { p: Placed; def: BuildingDef; entry: Tile; center: [number, number] }
type Walker = { pts: [number, number][]; seg: number; f: number; speed: number; wait: number; home: B; ox: number; oz: number; visible: boolean; back: boolean; dest?: B; phase: number }

/** Turns a tile path into world points with a lateral lane offset. */
function lanePoints(path: Tile[], lane: number, from?: [number, number], to?: [number, number]): [number, number][] {
  const pts: [number, number][] = []
  if (from) pts.push(from)
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]
    let dx = b[0] - a[0], dz = b[1] - a[1]
    const len = Math.hypot(dx, dz) || 1
    dx /= len; dz /= len
    // keep left (left = (dz, -dx))
    pts.push([W(path[i][0]) + dz * lane, W(path[i][1]) - dx * lane])
  }
  if (to) pts.push(to)
  return pts
}

function advance(w: { pts: [number, number][]; seg: number; f: number }, dist: number) {
  while (dist > 0 && w.seg < w.pts.length - 1) {
    const [ax, az] = w.pts[w.seg], [bx, bz] = w.pts[w.seg + 1]
    const L = Math.hypot(bx - ax, bz - az) || 0.0001
    const left = (1 - w.f) * L
    if (dist < left) { w.f += dist / L; dist = 0 } else { dist -= left; w.seg++; w.f = 0 }
  }
  const i = Math.min(w.seg, w.pts.length - 2)
  const [ax, az] = w.pts[Math.max(0, i)], [bx, bz] = w.pts[Math.min(w.pts.length - 1, i + 1)]
  const f = w.seg >= w.pts.length - 1 ? 1 : w.f
  return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, dx: bx - ax, dz: bz - az, done: w.seg >= w.pts.length - 1 }
}

export function Agents() {
  const placed = useGame((s) => s.placed)
  const customs = useGame((s) => s.customs)
  const season = useGame((s) => s.season)
  const phase = useGame((s) => s.phase)

  const world = useMemo(() => {
    const g = new RoadGraph(placed)
    const all: B[] = []
    for (const p of placed) {
      const def = getDef(p.defId, customs)
      if (!def || isRoad(def.id) || def.id === 'tree') continue
      const entry = g.entry(p, def)
      if (!entry) continue
      const [cx, cz] = centerOf(p, def)
      all.push({ p, def, entry, center: [cx - GRID / 2, cz - GRID / 2] })
    }
    const homes = all.filter((b) => b.def.residents)
    const dests = all.filter((b) => !b.def.residents)
    const stops = all.filter((b) => b.def.id === 'busstop' || b.def.id === 'mrt' || b.def.services?.transit)
    const { stats, morale } = liveScores({ placed, customs, season, budget: 0 })
    const roadKinds = new Map<string, string>()
    for (const p of placed) if (isRoad(p.defId)) roadKinds.set(`${p.x},${p.z}`, p.defId)
    const deck = deckHeight(roadKinds, GRID)
    // people waiting at bus stops: two on the bench, one standing (bench/roof positions follow the stop's rotation)
    const waiting: { x: number; z: number; h: number; sit: boolean }[] = []
    for (const b of all) if (b.def.id === 'busstop') {
      const a = -b.p.rot * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a)
      for (const [lx, lz, sit] of [[-0.12, -0.2, 1], [0.1, -0.2, 1], [0.3, -0.02, 0]] as const)
        waiting.push({ x: b.center[0] + lx * c + lz * sn, z: b.center[1] - lx * sn + lz * c, h: a, sit: !!sit })
    }
    return { g, homes, dests, stops, stats, morale, deck, waiting }
  }, [placed, customs, season])

  // ---------- citizens ----------
  const nCit = Math.min(MAX_PEOPLE - 60, Math.max(world.homes.length ? 160 : 0, Math.round(world.stats.population / 2)))
  const crowd = useRef<CrowdApi>(null)
  const walkers = useRef<Walker[]>([])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const newTrip = (w: Walker) => {
    const { g, dests, homes } = world
    if (!w.back) {
      const pool = dests.length ? dests : homes
      const dest = pool[Math.floor(Math.random() * pool.length)]
      const path = g.path(w.home.entry, dest.entry)
      w.dest = dest
      w.pts = path ? lanePoints(path, w.ox, w.home.center, dest.center) : [w.home.center, w.home.center]
    } else {
      const path = w.dest ? g.path(w.dest.entry, w.home.entry) : null
      w.pts = path && w.dest ? lanePoints(path, w.ox, w.dest.center, w.home.center) : [w.home.center, w.home.center]
    }
    w.seg = 0; w.f = 0
  }

  useEffect(() => {
    const ws: Walker[] = []
    const { homes } = world
    if (!homes.length) { walkers.current = []; return }
    const weights = homes.map((h) => h.def.residents ?? 1)
    const total = weights.reduce((a, b) => a + b, 0)
    for (let i = 0; i < nCit; i++) {
      let r = Math.random() * total, k = 0
      while (r > weights[k]) r -= weights[k++]
      const w: Walker = { pts: [], seg: 0, f: 0, speed: 0.3 + Math.random() * 0.18, wait: Math.random() * 4, phase: Math.random() * 6, home: homes[Math.min(k, homes.length - 1)], ox: (Math.random() < 0.5 ? -1 : 1) * (0.41 + Math.random() * 0.05), oz: 0, visible: false, back: Math.random() < 0.5 }
      newTrip(w)
      // start mid-trip so the city looks alive instantly
      advance(w, Math.random() * 12)
      ws.push(w)
    }
    walkers.current = ws
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, nCit])

  // ---------- buses ----------
  const busRoute = useMemo(() => {
    const { stops, g } = world
    if (stops.length < 2) return null
    const pts: [number, number][] = []
    const stopIdx: number[] = []
    for (let i = 0; i < stops.length; i++) {
      const a = stops[i], b = stops[(i + 1) % stops.length]
      const path = g.path(a.entry, b.entry)
      if (!path) continue
      stopIdx.push(pts.length)
      pts.push(...lanePoints(path, 0.2))
    }
    return pts.length > 2 ? { pts, stopIdx } : null
  }, [world])
  const nBus = busRoute ? Math.min(5, Math.max(1, Math.ceil(world.stops.length / 2))) : 0
  const buses = useRef<{ seg: number; f: number; wait: number; pts: [number, number][] }[]>([])
  const busRefs = useRef<(THREE.Group | null)[]>([])
  useEffect(() => {
    if (!busRoute) { buses.current = []; return }
    buses.current = [...Array(nBus)].map((_, i) => ({ pts: busRoute.pts, seg: Math.floor((i / nBus) * (busRoute.pts.length - 1)), f: 0, wait: 0 }))
  }, [busRoute, nBus])

  // ---------- cars ----------
  const roads = world.g.list
  const nCar = roads.length > 3 ? Math.min(140, Math.round(world.stats.population / 30 * (1 - world.stats.coverage.transit * 0.5)) + 4) : 0
  const carMesh = useRef<THREE.InstancedMesh>(null)
  const carTop = useRef<THREE.InstancedMesh>(null)
  const cars = useRef<{ pts: [number, number][]; seg: number; f: number; speed: number }[]>([])
  const newCarTrip = (c: { pts: [number, number][]; seg: number; f: number }) => {
    const a = c.pts.length ? roadNear(c.pts[c.pts.length - 1]) : roads[Math.floor(Math.random() * roads.length)]
    const b = roads[Math.floor(Math.random() * roads.length)]
    const path = world.g.path(a, b)
    c.pts = path && path.length > 1 ? lanePoints(path, 0.2) : [[W(a[0]), W(a[1])], [W(a[0]), W(a[1])]]
    c.seg = 0; c.f = 0
  }
  const roadNear = (pt: [number, number]): Tile => [Math.round(pt[0] + GRID / 2 - 0.5), Math.round(pt[1] + GRID / 2 - 0.5)]
  useEffect(() => {
    cars.current = [...Array(nCar)].map(() => {
      const c = { pts: [] as [number, number][], seg: 0, f: 0, speed: 1.1 + Math.random() * 0.6 }
      newCarTrip(c)
      return c
    })
    if (carMesh.current) {
      const col = new THREE.Color()
      for (let i = 0; i < nCar; i++) carMesh.current.setColorAt(i, col.set(CARS[i % CARS.length]))
      if (carMesh.current.instanceColor) carMesh.current.instanceColor.needsUpdate = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, nCar])

  crowdProbe.pick = () => {
    const ws = walkers.current
    for (let k = 0; k < 20 && ws.length; k++) { const i = Math.floor(Math.random() * ws.length); if (ws[i].wait <= 0) return i }
    return -1
  }
  crowdProbe.pos = (i) => {
    const w = walkers.current[i]
    if (!w || w.wait > 0) return null
    const r = advance(w, 0)
    return [r.x, world.deck(r.x, r.z), r.z]
  }

  // ---------- frame loop ----------
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05) * (phase === 'simulate' ? clock.speed : 1)
    if (phase === 'simulate') {
      clock.elapsed += dt
      clock.t = (0.3 + (clock.elapsed / clock.duration) * 3) % 1
    }
    const congestion = world.stats.congestion
    const time = state.clock.elapsedTime
    // walkers
    const cr = crowd.current
    if (cr) {
      const ws = walkers.current
      for (let i = 0; i < ws.length; i++) {
        const w = ws[i]
        if (w.wait > 0) {
          w.wait -= dt
          cr.hide(i)
          if (w.wait <= 0) { w.back = !w.back; newTrip(w) }
          continue
        }
        const r = advance(w, dt * w.speed)
        if (r.done) w.wait = 0.4 + Math.random() * 1.6
        w.phase += dt * w.speed * 70
        cr.set(i, r.x, world.deck(r.x, r.z), r.z, Math.atan2(r.dx, r.dz), w.phase, true)
      }
      world.waiting.forEach((p, k) => cr.set(ws.length + k, p.x, p.sit ? 0.015 : 0.06, p.z, p.h, time + k, false, p.sit))
      cr.commit(ws.length + world.waiting.length)
    }
    // buses
    if (busRoute) buses.current.forEach((b, i) => {
      if (b.wait > 0) b.wait -= dt
      else {
        const before = b.seg
        const r = advance(b, dt * 1.3 * (1 - congestion * 0.5))
        if (busRoute.stopIdx.some((s) => s > before && s <= b.seg)) b.wait = 1.6
        if (r.done) { b.seg = 0; b.f = 0 }
      }
      const r = advance(b, 0)
      const g = busRefs.current[i]
      if (g) { g.position.set(r.x, world.deck(r.x, r.z), r.z); if (r.dx || r.dz) g.rotation.y = Math.atan2(r.dx, r.dz) }
    })
    // cars
    if (carMesh.current && carTop.current) {
      const cs = cars.current
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i]
        const r = advance(c, dt * c.speed * (1 - congestion * 0.75))
        if (r.done) newCarTrip(c)
        const y = world.deck(r.x, r.z)
        dummy.position.set(r.x, y + 0.05, r.z)
        if (r.dx || r.dz) dummy.rotation.set(0, Math.atan2(r.dx, r.dz), 0)
        dummy.updateMatrix()
        carMesh.current.setMatrixAt(i, dummy.matrix)
        dummy.position.y = y + 0.1
        dummy.updateMatrix()
        carTop.current.setMatrixAt(i, dummy.matrix)
      }
      carMesh.current.count = carTop.current.count = cs.length
      carMesh.current.instanceMatrix.needsUpdate = true
      carTop.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <Crowd ref={crowd} max={MAX_PEOPLE} />
      <instancedMesh ref={carMesh} args={[undefined, undefined, 140]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.17, 0.065, 0.42]} />
        <meshStandardMaterial roughness={0.35} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={carTop} args={[undefined, undefined, 140]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.15, 0.05, 0.22]} />
        <meshStandardMaterial color="#26323d" roughness={0.1} metalness={0.5} />
      </instancedMesh>
      {[...Array(nBus)].map((_, i) => (
        <group key={i} ref={(el) => { busRefs.current[i] = el }}>
          <mesh position={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.23, 0.25, 1.05]} />
            <meshStandardMaterial color={i % 2 ? '#e63946' : '#2a9d8f'} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <boxGeometry args={[0.235, 0.08, 0.98]} />
            <meshStandardMaterial color="#1e2a33" roughness={0.1} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.22, 0.012, 1.0]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          {[-0.36, 0.34].map((z) => [-1, 1].map((x) => (
            <mesh key={`${z}${x}`} position={[x * 0.11, 0.035, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, 0.03, 10]} />
              <meshStandardMaterial color="#1a1a1a" />
            </mesh>
          )))}
        </group>
      ))}
      {phase === 'simulate' && <Reactions homes={world.homes} stats={world.stats} morale={world.morale} />}
    </group>
  )
}

/** Floating emoji speech bubbles showing how citizens feel. */
function Reactions({ homes, stats, morale }: { homes: B[]; stats: ReturnType<typeof liveScores>['stats']; morale: number }) {
  const [bubbles, setBubbles] = useState<{ id: number; x: number; z: number; y: number; e: string }[]>([])
  useEffect(() => {
    if (!homes.length) return
    const weak = NEEDS.filter((n) => stats.coverage[n] < 0.5)
    const sadEmoji: Record<string, string> = { health: '🤒', education: '📚❓', safety: '😨', fun: '🥱', shopping: '🛒❓', food: '🍜❓', transit: '🚌❓', green: '🌳❓' }
    const id = setInterval(() => {
      const h = homes[Math.floor(Math.random() * homes.length)]
      const happy = Math.random() * 100 < morale
      let e = happy ? ['😊', '😍', '🥳', '👍', '❤️', '😄'][Math.floor(Math.random() * 6)] : '😠'
      if (!happy && weak.length) e = sadEmoji[weak[Math.floor(Math.random() * weak.length)]]
      if (!happy && stats.congestion > 0.4 && Math.random() < 0.3) e = '🚗💢'
      if (!happy && stats.pollution > 0.2 && Math.random() < 0.3) e = '😷'
      const b = { id: Math.random(), x: h.center[0], z: h.center[1], y: h.def.id === 'hdb' || h.def.id === 'condo' ? 3 + (h.p.variant ?? 0) * 0.3 : 1.1, e }
      setBubbles((bs) => [...bs.slice(-7), b])
    }, 900)
    return () => clearInterval(id)
  }, [homes, morale, stats])
  return (
    <>
      {bubbles.map((b) => (
        <Html key={b.id} position={[b.x, b.y, b.z]} center zIndexRange={[10, 0]}>
          <div className="bubble">{b.e}</div>
        </Html>
      ))}
    </>
  )
}
