import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, Cyl, Label, Tree, glow, mat } from '../kit'
import type { BProps } from './types'

export function Park({ w, d }: BProps) {
  const trees = useMemo(() => [[-0.65, -0.6], [0.7, -0.55], [-0.7, 0.55], [0.6, 0.7], [-0.2, -0.75], [0.25, 0.75], [0.8, 0.1]], [])
  const water = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (water.current) water.current.position.y = 0.25 + Math.sin(clock.elapsedTime * 3) * 0.02 })
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.04, 0.04, d - 0.04]} m={mat('#7fb069', 0.95)} />
      {/* paths */}
      <B p={[0, 0.045, 0]} s={[w - 0.1, 0.01, 0.14]} m={mat('#e6dcc6', 0.9)} />
      <B p={[0, 0.045, 0]} s={[0.14, 0.01, d - 0.1]} m={mat('#e6dcc6', 0.9)} />
      {/* fountain */}
      <Cyl p={[0, 0.07, 0]} r={0.3} h={0.06} m={mat('#d8d2c4', 0.7)} seg={28} />
      <Cyl p={[0, 0.09, 0]} r={0.26} h={0.04} m={mat('#56b4d3', 0.05, 0.1)} seg={28} />
      <Cyl p={[0, 0.15, 0]} r={0.04} h={0.14} m={mat('#d8d2c4', 0.7)} seg={10} />
      <mesh ref={water} position={[0, 0.25, 0]}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#bfe9f7" transparent opacity={0.8} /></mesh>
      {trees.map(([x, z], i) => <Tree key={i} p={[x, 0.04, z]} s={1 + (i % 3) * 0.15} kind={i} />)}
      {/* benches */}
      {[[-0.35, 0.18], [0.35, -0.18]].map(([x, z], i) => <B key={i} p={[x, 0.08, z]} s={[0.2, 0.04, 0.06]} m={mat('#8a5a3b')} />)}
      {/* flower beds */}
      {[[0.45, 0.4, '#ff8fab'], [-0.45, -0.35, '#ffd166'], [-0.45, 0.3, '#cdb4db']].map(([x, z, c], i) => (
        <B key={i} p={[x as number, 0.06, z as number]} s={[0.22, 0.04, 0.14]} m={mat(c as string, 0.9)} round={0.02} />
      ))}
    </group>
  )
}

export function Playground() {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[0.94, 0.04, 0.94]} m={mat('#f1c27d', 0.95)} />
      <B p={[0, 0.045, 0]} s={[0.8, 0.01, 0.8]} m={mat('#ef8354', 0.9)} />
      {/* slide tower */}
      <B p={[-0.2, 0.25, -0.15]} s={[0.22, 0.4, 0.22]} m={mat('#4ea8de', 0.6)} />
      <mesh position={[-0.2, 0.52, -0.15]} castShadow material={mat('#ffd166', 0.6)}><coneGeometry args={[0.18, 0.18, 4]} /></mesh>
      <B p={[0.05, 0.22, -0.15]} s={[0.4, 0.03, 0.12]} r={[0, 0, -0.6]} m={mat('#e63946', 0.4)} />
      {/* swings */}
      <B p={[0.15, 0.32, 0.25]} s={[0.5, 0.025, 0.025]} m={mat('#577590')} />
      {[-0.1, 0.4].map((x) => <B key={x} p={[x, 0.17, 0.25]} s={[0.025, 0.3, 0.025]} m={mat('#577590')} />)}
      {[0.05, 0.25].map((x) => <B key={x} p={[x, 0.12, 0.25]} s={[0.06, 0.015, 0.04]} m={mat('#ffd166')} />)}
      <Tree p={[0.35, 0.04, -0.3]} s={0.6} kind={1} />
    </group>
  )
}

export function Lake({ w, d }: BProps) {
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    const n = 28
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = 1 + Math.sin(a * 3) * 0.08 + Math.cos(a * 2) * 0.06
      const x = Math.cos(a) * r * (w / 2 - 0.35), y = Math.sin(a) * r * (d / 2 - 0.35)
      i ? s.lineTo(x, y) : s.moveTo(x, y)
    }
    return s
  }, [w, d])
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.04, 0.04, d - 0.04]} m={mat('#86b86b', 0.95)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#e2d5b6" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]} scale={0.9} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#3d9bc1" roughness={0.08} metalness={0.2} />
      </mesh>
      {/* boardwalk */}
      <B p={[0.45, 0.08, 0.2]} s={[1.1, 0.03, 0.14]} m={mat('#a0714f', 0.8)} />
      <B p={[0.95, 0.12, 0.2]} s={[0.25, 0.08, 0.25]} m={mat('#a0714f', 0.8)} />
      {[[-1.25, -1.2], [1.25, -1.2], [-1.25, 1.2], [1.2, 1.25], [0, -1.3], [-1.3, 0]].map(([x, z], i) => <Tree key={i} p={[x, 0.04, z]} s={1.1} kind={i + 1} />)}
      {/* little boat */}
      <B p={[-0.4, 0.08, -0.3]} s={[0.2, 0.04, 0.08]} m={mat('#ffffff', 0.5)} round={0.015} />
    </group>
  )
}

export function Stadium({ w, d, team = 'FC', color = '#e63946', team2 = '#ffffff' }: BProps) {
  const rx = w / 2 - 0.2, rz = d / 2 - 0.2
  const standGeo = useMemo(() => {
    // elliptical tiered bowl via lathe, scaled to ellipse
    const pts = [new THREE.Vector2(0.62, 0), new THREE.Vector2(0.66, 0.02), new THREE.Vector2(1.0, 0.55), new THREE.Vector2(1.0, 0.62), new THREE.Vector2(0.97, 0.62), new THREE.Vector2(0.97, 0.05), new THREE.Vector2(0.62, 0.05)]
    return new THREE.LatheGeometry(pts, 64)
  }, [])
  const pitch = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 340
    const g = c.getContext('2d')!
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#4f9e3f' : '#5aad48'; g.fillRect(i * 51.2, 0, 51.2, 340) }
    g.strokeStyle = '#fff'; g.lineWidth = 4
    g.strokeRect(20, 20, 472, 300); g.beginPath(); g.moveTo(256, 20); g.lineTo(256, 320); g.stroke()
    g.beginPath(); g.arc(256, 170, 44, 0, Math.PI * 2); g.stroke()
    g.strokeRect(20, 100, 60, 140); g.strokeRect(432, 100, 60, 140)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return t
  }, [])
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, d - 0.06]} m={mat('#cfc8b8', 0.95)} />
      <mesh geometry={standGeo} scale={[rx, 1.6, rz]} position={[0, 0.04, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {/* seat stripes */}
      <mesh scale={[rx * 0.84, 1, rz * 0.84]} position={[0, 0.5, 0]}>
        <torusGeometry args={[1, 0.025, 6, 64]} />
        <meshStandardMaterial color={team2} />
      </mesh>
      {/* roof ring */}
      <mesh scale={[rx * 1.0, rz * 1.0, 1]} position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.93, 0.035, 6, 72]} />
        <meshStandardMaterial color="#f4f4f1" roughness={0.35} metalness={0.4} />
      </mesh>
      {/* translucent canopy */}
      <mesh scale={[rx, rz, 1]} position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.96, 72]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.55} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* facade columns */}
      {[...Array(28)].map((_, i) => {
        const a = (i / 28) * Math.PI * 2
        return <B key={i} p={[Math.cos(a) * rx * 1.01, 0.5, Math.sin(a) * rz * 1.01]} s={[0.05, 0.96, 0.05]} r={[0, -a, 0]} m={mat(team2, 0.5)} />
      })}
      <mesh scale={[rx * 1.012, 1, rz * 1.012]} position={[0, 0.35, 0]}>
        <cylinderGeometry args={[1, 1, 0.06, 72, 1, true]} />
        <meshStandardMaterial color={team2} roughness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]} receiveShadow>
        <planeGeometry args={[rx * 1.15, rz * 1.15]} />
        <meshStandardMaterial map={pitch} roughness={0.9} />
      </mesh>
      {/* goals */}
      {[-1, 1].map((s) => <B key={s} p={[s * rx * 0.55, 0.12, 0]} s={[0.03, 0.1, 0.3]} m={mat('#ffffff')} />)}
      {/* floodlights */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <group key={i} position={[sx * (rx - 0.05), 0, sz * (rz - 0.05)]}>
          <Cyl p={[0, 0.9, 0]} r={0.03} h={1.8} m={mat('#b8bcc2', 0.4, 0.7)} seg={6} />
          <B p={[0, 1.85, 0]} s={[0.25, 0.15, 0.05]} r={[0, Math.atan2(sx, sz), 0]} m={glow('#fffbe6', 2.2)} />
        </group>
      ))}
      <Label text={team.toUpperCase()} p={[0, 1.3, rz + 0.06]} w={1.6} size={0.18} bg={color} color={team2} />
      {/* players */}
      {[...Array(10)].map((_, i) => (
        <mesh key={i} position={[((i * 0.37) % 1.8) - 0.9, 0.12, ((i * 0.53) % 1.2) - 0.6]} castShadow>
          <capsuleGeometry args={[0.025, 0.06, 2, 6]} />
          <meshStandardMaterial color={i % 2 ? color : '#1d3557'} />
        </mesh>
      ))}
    </group>
  )
}

export function TreeTile() {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[0.9, 0.04, 0.9]} m={mat('#86b86b', 0.95)} />
      <Tree p={[-0.15, 0.04, -0.1]} s={1.3} kind={1} />
      <Tree p={[0.2, 0.04, 0.2]} s={1.0} kind={2} />
    </group>
  )
}
