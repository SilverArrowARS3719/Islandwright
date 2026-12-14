import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, Cyl, Label, Tower, Tree, glow, mat } from '../kit'
import type { BProps } from './types'

export const streetLightMat = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0.2, toneMapped: false })

export function BusStop() {
  return (
    <group>
      <B p={[0, 0.03, 0]} s={[0.94, 0.06, 0.94]} m={mat('#d5cfc4', 0.9)} />
      {/* roof ≈2.6 m, bench ≈0.45 m: sized for the 1.7 m citizens */}
      <B p={[0, 0.29, -0.13]} s={[0.72, 0.02, 0.34]} m={mat('#2a9d8f', 0.5)} />
      {[-0.33, 0.33].map((x) => <B key={x} p={[x, 0.17, -0.28]} s={[0.025, 0.24, 0.025]} m={mat('#495057')} />)}
      <B p={[0, 0.17, -0.29]} s={[0.62, 0.2, 0.008]} m={mat('#bde0fe', 0.1, 0.2, { transparent: true, opacity: 0.5 })} />
      <B p={[0, 0.05, -0.2]} s={[0.5, 0.015, 0.07]} m={mat('#8a5a3b')} />
      <B p={[0, 0.085, -0.237]} s={[0.5, 0.05, 0.012]} m={mat('#8a5a3b')} />
      {[-0.2, 0.2].map((x) => <B key={x} p={[x, 0.025, -0.2]} s={[0.015, 0.04, 0.06]} m={mat('#495057')} />)}
      <Cyl p={[0.4, 0.14, 0.15]} r={0.008} h={0.28} m={mat('#495057')} seg={5} />
      <B p={[0.4, 0.27, 0.15]} s={[0.08, 0.08, 0.015]} m={glow('#ffffff', 0.4)} />
      <Label text="BUS" p={[0.4, 0.27, 0.16]} w={0.075} size={0.045} bg="#e63946" />
    </group>
  )
}

export function MRT({ w, color = '#e63946' }: BProps) {
  const roofGeo = useMemo(() => new THREE.CylinderGeometry(0.55, 0.55, w - 0.2, 24, 1, true, -Math.PI / 2, Math.PI), [w])
  return (
    <group>
      <B p={[0, 0.03, 0]} s={[w - 0.04, 0.06, 0.94]} m={mat('#d5cfc4', 0.9)} />
      {/* elevated platform */}
      {[-1.1, -0.4, 0.4, 1.1].map((x) => <Cyl key={x} p={[x, 0.3, 0]} r={0.06} h={0.55} m={mat('#e9e5dc', 0.7)} seg={10} />)}
      <B p={[0, 0.62, 0]} s={[w - 0.1, 0.1, 0.75]} m={mat('#efebe2', 0.6)} />
      <mesh geometry={roofGeo} rotation={[0, 0, Math.PI / 2]} position={[0, 0.68, 0]} scale={[1, 1, 0.75]} castShadow>
        <meshStandardMaterial color="#c3dbe3" roughness={0.1} metalness={0.4} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      {/* train */}
      <B p={[0, 0.82, 0.12]} s={[w - 0.5, 0.26, 0.24]} m={mat('#f5f5f2', 0.4, 0.3)} round={0.06} />
      <B p={[0, 0.85, 0.245]} s={[w - 0.6, 0.08, 0.01]} m={mat('#33414d', 0.2)} />
      <B p={[0, 0.74, 0.245]} s={[w - 0.55, 0.03, 0.01]} m={mat(color)} />
      {/* entrance */}
      <Tower p={[0, 0.06, 0.3]} s={[0.6, 0.45, 0.25]} style="glass" floors={2} />
      <Label text="MRT" p={[0, 0.4, 0.43]} w={0.35} size={0.1} bg={color} />
    </group>
  )
}

/** Rising smoke plumes (kept out of the merged building so it can animate). */
export function Smoke({ points }: { points: [number, number][] }) {
  const smoke = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    smoke.current?.children.forEach((c, i) => {
      c.position.y += dt * 0.35
      c.scale.multiplyScalar(1 + dt * 0.2)
      if (c.position.y > 3.2) { c.position.y = 2.1 + (i % 3) * 0.05; c.scale.setScalar(0.35) }
    })
  })
  return (
    <group ref={smoke}>
      {[...Array(6)].map((_, i) => {
        const [x, z] = points[i % points.length]
        return (
          <mesh key={i} position={[x, 2.1 + i * 0.18, z]} scale={0.35 + i * 0.06}>
            <icosahedronGeometry args={[0.3, 1]} />
            <meshStandardMaterial color="#e9e6e1" transparent opacity={0.55} roughness={1} flatShading />
          </mesh>
        )
      })}
    </group>
  )
}

export function PowerPlant({ w, d }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, d - 0.06]} m={mat('#b9b4aa', 0.95)} />
      {/* cooling towers (hyperboloid) */}
      {[[-0.75, -0.6], [0.2, -0.75]].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.0, z]} castShadow receiveShadow>
          <latheGeometry args={[[new THREE.Vector2(0.55, -1), new THREE.Vector2(0.38, 0.2), new THREE.Vector2(0.42, 0.95), new THREE.Vector2(0.4, 0.95)], 28]} />
          <meshStandardMaterial color="#d8d4cc" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Tower p={[0.3, 0.04, 0.6]} s={[1.8, 0.9, 0.9]} style="concrete" floors={3} />
      <Cyl p={[1.05, 1.1, -0.1]} r={0.1} r2={0.08} h={2.2} m={mat('#c9c3b9', 0.8)} />
      {[0.4, 1.4, 1.9].map((y) => <Cyl key={y} p={[1.05, y, -0.1]} r={0.105} h={0.08} m={mat('#d62828')} />)}
      <Label text="POWER" p={[0.3, 0.7, 1.06]} w={0.6} size={0.1} bg="#f4a261" />
    </group>
  )
}

export function Solar({ w, d }: BProps) {
  const panel = mat('#1f3b63', 0.2, 0.6)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, d - 0.06]} m={mat('#a9c98a', 0.95)} />
      {[...Array(4)].map((_, r) => [...Array(3)].map((_, c) => (
        <group key={`${r}${c}`} position={[-0.6 + c * 0.6, 0.18, -0.68 + r * 0.45]}>
          <B p={[0, 0, 0]} s={[0.52, 0.02, 0.3]} r={[-0.5, 0, 0]} m={panel} />
          <B p={[0, -0.08, 0]} s={[0.02, 0.14, 0.02]} m={mat('#999999')} />
        </group>
      )))}
      <Tree p={[0.85, 0.04, 0.85]} s={0.7} kind={2} />
    </group>
  )
}

export function WaterWorks({ w, d }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, d - 0.06]} m={mat('#c7c2b6', 0.95)} />
      {[[-0.5, -0.45], [0.45, -0.45]].map(([x, z], i) => (
        <group key={i}>
          <Cyl p={[x, 0.25, z]} r={0.38} h={0.42} m={mat('#e9ecef', 0.6)} seg={28} />
          <Cyl p={[x, 0.47, z]} r={0.35} h={0.02} m={mat('#4fb3d9', 0.05, 0.1)} seg={28} />
        </group>
      ))}
      <Tower p={[0, 0.04, 0.5]} s={[1.3, 0.55, 0.55]} style="concrete" floors={2} tint="#e6f3f8" />
      <Cyl p={[0.65, 0.9, 0.5]} r={0.12} h={0.5} m={mat('#5aa9d6', 0.5)} />
      <Cyl p={[0.65, 0.45, 0.5]} r={0.03} h={0.5} m={mat('#999999')} seg={6} />
      <Label text="WATER" p={[-0.1, 0.4, 0.78]} w={0.5} size={0.09} bg="#219ebc" />
    </group>
  )
}
