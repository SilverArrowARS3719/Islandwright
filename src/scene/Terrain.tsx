import { useMemo } from 'react'
import * as THREE from 'three'
import { GRID } from '../game/catalog'
import { makeIsland } from '../game/island'
import { useGame } from '../game/store'
import { Tree } from './kit'

function grassTexture(repeat: number) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#6fa553'; g.fillRect(0, 0, 512, 512)
  let s = 11
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(70,120,50,0.18)' : 'rgba(190,220,140,0.16)'
    g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3)
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace
  return t
}

function shapeFrom(pts: [number, number][], hole?: { x: number; z: number; r: number }) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))
  if (hole) {
    const h = new THREE.Path()
    h.absarc(hole.x, -hole.z, hole.r, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  return s
}

/** Grid lines only where you're allowed to build. */
function gridTexture(buildable: (x: number, z: number) => boolean) {
  const S = 16, c = document.createElement('canvas'); c.width = c.height = GRID * S
  const g = c.getContext('2d')!
  for (let x = 0; x < GRID; x++) for (let z = 0; z < GRID; z++) {
    if (!buildable(x, z)) continue
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x * S, z * S, S, S)
    g.strokeStyle = (x % 5 === 0 || z % 5 === 0) ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.2)'
    g.lineWidth = 1; g.strokeRect(x * S + 0.5, z * S + 0.5, S - 1, S - 1)
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export function Terrain({ showGrid }: { showGrid: boolean }) {
  const seed = useGame((s) => s.islandSeed)
  const isl = makeIsland(seed)
  const { landGeo, beachGeo, grass, grid, decor } = useMemo(() => {
    const landGeo = new THREE.ExtrudeGeometry(shapeFrom(isl.outline, isl.lake), { depth: 1.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.12, bevelSegments: 3, curveSegments: 48 })
    const beachGeo = new THREE.ExtrudeGeometry(shapeFrom(isl.coast, isl.lake && { ...isl.lake, r: isl.lake.r + 0.6 }), { depth: 1, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.6, bevelSegments: 4, curveSegments: 48 })
    const grass = grassTexture(0.18)
    const grid = gridTexture(isl.buildable)
    const decor: [number, number, number, number][] = []
    let s = seed % 100000 + 3
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 900 && decor.length < 170; i++) {
      const x = (r() - 0.5) * (GRID + 4), z = (r() - 0.5) * (GRID + 4)
      const tx = Math.floor(x + GRID / 2), tz = Math.floor(z + GRID / 2)
      if (!isl.land(x, z) || isl.buildable(tx, tz)) continue
      // keep away from the buildable edge a little
      if (isl.buildable(tx + 1, tz) && isl.buildable(tx - 1, tz) && r() < 0.7) continue
      decor.push([x, z, 1.2 + r() * 1.4, Math.floor(r() * 5)])
    }
    return { landGeo, beachGeo, grass, grid, decor }
  }, [isl, seed])

  return (
    <group>
      <mesh geometry={landGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.28, 0]} receiveShadow castShadow>
        <meshStandardMaterial attach="material-0" map={grass} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#8a6a4a" roughness={1} />
      </mesh>
      <mesh geometry={beachGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]} receiveShadow>
        <meshStandardMaterial color="#e2c58f" roughness={1} />
      </mesh>
      {showGrid && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[GRID, GRID]} />
          <meshBasicMaterial map={grid} transparent depthWrite={false} />
        </mesh>
      )}
      {/* sea */}
      <mesh position={[0, -0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[600, 64]} />
        <meshStandardMaterial color="#2b8fb3" roughness={0.15} metalness={0.2} />
      </mesh>
      {/* distant islands */}
      {[[-90, -120, 22], [130, -60, 18], [60, 140, 26], [-150, 70, 20]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, -2, z]} scale={[1, 0.35, 1]}><sphereGeometry args={[r, 24, 16]} /><meshStandardMaterial color="#6f9a5c" roughness={1} flatShading /></mesh>
      ))}
      {decor.map(([x, z, s, k], i) => <Tree key={i} p={[x, 0, z]} s={s} kind={k} />)}
    </group>
  )
}
