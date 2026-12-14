import { B, Cyl, Label, Tower, Tree, glow, mat } from '../kit'
import type { BProps } from './types'

export function Hawker({ w, d, color = '#2a9d8f' }: BProps) {
  const roof = mat(color, 0.6)
  const post = mat('#f2efe6', 0.6)
  return (
    <group>
      <B p={[0, 0.03, 0]} s={[w - 0.08, 0.06, d - 0.08]} m={mat('#d8cfbe', 0.9)} />
      {[-0.75, 0, 0.75].map((x) => [-0.75, 0, 0.75].map((z) => <Cyl key={`${x}${z}`} p={[x, 0.35, z]} r={0.03} h={0.6} m={post} seg={8} />))}
      {/* tiered roof */}
      <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={roof}><coneGeometry args={[1.35, 0.4, 4]} /></mesh>
      <mesh position={[0, 1.06, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mat('#e9c46a', 0.6)}><coneGeometry args={[0.55, 0.3, 4]} /></mesh>
      {/* stalls */}
      {[-0.55, -0.18, 0.18, 0.55].map((x, i) => (
        <group key={x} position={[x, 0.06, -0.65]}>
          <B p={[0, 0.15, 0]} s={[0.32, 0.3, 0.22]} m={mat(['#f4a261', '#e76f51', '#ffd166', '#a8dadc'][i], 0.7)} />
          <B p={[0, 0.34, 0.07]} s={[0.3, 0.06, 0.02]} m={glow('#fff3c4', 0.8)} />
        </group>
      ))}
      {/* tables */}
      {[-0.45, 0.05, 0.55].map((x) => [0.05, 0.5].map((z) => (
        <group key={`${x}${z}`} position={[x, 0.06, z]}>
          <Cyl p={[0, 0.07, 0]} r={0.09} h={0.02} m={mat('#ffffff', 0.4)} />
          <Cyl p={[0, 0.03, 0]} r={0.015} h={0.07} m={mat('#999999')} seg={6} />
        </group>
      )))}
      <Label text="HAWKER CENTRE" p={[0, 0.58, 0.92]} w={0.9} size={0.08} bg="#264653" />
    </group>
  )
}

export function Shophouse({ w, color }: BProps) {
  const palette = [color ?? '#ffafcc', '#bde0fe', '#ffd6a5', '#caffbf']
  const n = 4, uw = (w - 0.1) / n
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.04, 0.04, 0.92]} m={mat('#cfc6b4', 0.95)} />
      {[...Array(n)].map((_, i) => {
        const x = -w / 2 + 0.05 + uw * (i + 0.5)
        return (
          <group key={i} position={[x, 0, -0.05]}>
            <Tower p={[0, 0.04, 0]} s={[uw - 0.02, 0.8, 0.7]} style="shop" floors={2} tint={palette[i]} />
            <B p={[0, 0.88, 0.02]} s={[uw, 0.06, 0.76]} m={mat('#b5523b', 0.7)} />
            <B p={[0, 0.88, 0.36]} s={[uw - 0.02, 0.12, 0.03]} m={mat('#ffffff', 0.6)} />
            <B p={[0, 0.34, 0.4]} s={[uw - 0.04, 0.04, 0.12]} m={mat(['#e63946', '#2a9d8f', '#e9c46a', '#457b9d'][i], 0.7)} />
            <B p={[0, 0.2, 0.36]} s={[uw * 0.6, 0.25, 0.01]} m={glow('#ffe7b0', 0.6)} />
          </group>
        )
      })}
    </group>
  )
}

export function Mall({ w, d, color = '#ff7a59' }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#d9d3c5', 0.95)} />
      <B p={[-0.1, 0.6, -0.2]} s={[2.5, 1.12, 2.1]} m={mat('#f3eee4', 0.6)} round={0.08} />
      <Tower p={[-0.1, 0.06, 0.86]} s={[2.4, 0.95, 0.06]} style="glass" floors={3} />
      {/* glass atrium dome */}
      <mesh position={[-0.1, 1.15, -0.2]} castShadow>
        <sphereGeometry args={[0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a7dbe8" roughness={0.05} metalness={0.4} transparent opacity={0.75} />
      </mesh>
      <B p={[-0.1, 1.17, 0.88]} s={[2.5, 0.12, 0.08]} m={mat(color, 0.5)} />
      <Label text="SKYLINE MALL" p={[-0.1, 0.92, 0.95]} w={1.1} size={0.13} bg={color} />
      {/* entrance canopy */}
      <B p={[-0.1, 0.35, 1.05]} s={[0.8, 0.04, 0.35]} m={mat(color, 0.5)} />
      {/* rooftop garden */}
      {[-0.9, 0.7].map((x) => <Tree key={x} p={[x, 1.16, -0.8]} s={0.8} kind={x > 0 ? 1 : 4} />)}
      {/* car park strip */}
      {[...Array(6)].map((_, i) => <B key={i} p={[-1.2 + i * 0.25, 0.05, 1.32]} s={[0.02, 0.01, 0.2]} m={mat('#ffffff')} />)}
    </group>
  )
}

export function Office({ w, d, color = '#2ec4b6' }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#cfd2d4', 0.9)} />
      <Tower p={[-0.1, 0.04, -0.1]} s={[1.2, 6.2, 1.2]} style="office" floors={24} />
      <Tower p={[-0.1, 6.24, -0.1]} s={[0.85, 0.9, 0.85]} style="office" floors={3} />
      <B p={[-0.1, 7.18, -0.1]} s={[0.9, 0.06, 0.9]} m={mat(color, 0.4, 0.3)} />
      <Cyl p={[-0.1, 7.6, -0.1]} r={0.02} r2={0.005} h={0.8} m={mat('#cccccc', 0.3, 0.9)} seg={6} />
      <mesh position={[-0.1, 8.0, -0.1]}><sphereGeometry args={[0.04, 8, 8]} /><meshStandardMaterial color="#ff3b3b" emissive="#ff3b3b" emissiveIntensity={3} toneMapped={false} /></mesh>
      {/* vertical fins */}
      {[-0.7, 0.5].map((x) => <B key={x} p={[x, 3.15, 0.51]} s={[0.04, 6.2, 0.04]} m={mat(color, 0.4, 0.3)} />)}
      <B p={[-0.1, 0.25, 0.65]} s={[0.7, 0.04, 0.25]} m={mat('#33414d', 0.4, 0.5)} />
      <Tree p={[0.75, 0.04, 0.75]} s={0.8} kind={0} />
    </group>
  )
}

export function Factory({ w, d }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#bdb8ad', 0.95)} />
      {/* saw-tooth roof sheds */}
      {[...Array(4)].map((_, i) => (
        <group key={i} position={[-0.95 + i * 0.55, 0.04, -0.2]}>
          <B p={[0, 0.32, 0]} s={[0.54, 0.64, 1.3]} m={mat('#dcd7cc', 0.8)} />
          <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={mat('#5b7a99', 0.6, 0.3)}>
            <cylinderGeometry args={[0.32, 0.32, 1.3, 3, 1]} />
          </mesh>
        </group>
      ))}
      <Cyl p={[1.15, 0.9, -0.5]} r={0.12} r2={0.09} h={1.8} m={mat('#a9a39a', 0.8)} />
      <B p={[1.15, 1.7, -0.5]} s={[0.26, 0.06, 0.26]} m={mat('#d62828')} />
      <Label text="TECH WORKS" p={[-0.1, 0.5, 0.46]} w={0.8} size={0.09} bg="#495057" />
      {[0.7, 1.0].map((x) => <Cyl key={x} p={[x, 0.2, 0.6]} r={0.12} h={0.32} m={mat('#e9ecef', 0.4, 0.6)} />)}
    </group>
  )
}
