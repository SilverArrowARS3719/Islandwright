import { B, Cyl, Label, Tower, Tree, glow, mat } from '../kit'
import type { BProps } from './types'

function Cross({ p, s = 0.3 }: { p: [number, number, number]; s?: number }) {
  const red = glow('#ff3b3b', 1.2)
  return (
    <group position={p}>
      <B p={[0, 0, 0]} s={[s, s * 0.3, 0.04]} m={red} />
      <B p={[0, 0, 0]} s={[s * 0.3, s, 0.04]} m={red} />
    </group>
  )
}

export function Hospital({ w, d }: BProps) {
  const white = mat('#f5f6f2', 0.6)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#d6d9d4', 0.95)} />
      {/* main ward tower */}
      <Tower p={[-0.35, 0.04, -0.2]} s={[1.7, 2.6, 1.1]} style="white" floors={9} />
      <B p={[-0.35, 2.68, -0.2]} s={[1.76, 0.08, 1.16]} m={mat('#4aa3c4', 0.5)} />
      {/* helipad */}
      <Cyl p={[-0.35, 2.76, -0.2]} r={0.42} h={0.06} m={mat('#3b4148', 0.7)} seg={32} />
      <mesh position={[-0.35, 2.8, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, 0.36, 40]} />
        <meshStandardMaterial color="#ffd166" />
      </mesh>
      <Label text="H" p={[-0.35, 2.8, -0.2]} w={0.22} size={0.14} bg="#3b4148" color="#ffffff" />
      {/* annex + entrance canopy */}
      <Tower p={[0.85, 0.04, 0.0]} s={[0.9, 1.3, 1.4]} style="white" floors={4} />
      <B p={[0.6, 0.45, 0.82]} s={[0.9, 0.05, 0.4]} m={mat('#4aa3c4', 0.4)} />
      {[0.2, 1.0].map((x) => <Cyl key={x} p={[x, 0.24, 0.98]} r={0.025} h={0.42} m={white} seg={8} />)}
      <Cross p={[-0.35, 2.2, 0.36]} />
      <Label text="HOSPITAL" p={[0.85, 1.15, 0.71]} w={0.8} size={0.12} bg="#e63946" />
      {/* ambulance */}
      <group position={[0.2, 0.04, 0.75]}>
        <B p={[0, 0.08, 0]} s={[0.28, 0.14, 0.13]} m={mat('#ffffff', 0.4)} round={0.02} />
        <B p={[0, 0.16, 0]} s={[0.08, 0.03, 0.1]} m={glow('#ff4d4d', 2)} />
      </group>
      {[-1.3, 1.35].map((x) => <Tree key={x} p={[x, 0.04, 0.8]} s={0.9} kind={x > 0 ? 1 : 0} />)}
    </group>
  )
}

export function Clinic() {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[0.92, 0.04, 0.92]} m={mat('#d6d9d4', 0.95)} />
      <Tower p={[0, 0.04, -0.08]} s={[0.75, 0.75, 0.6]} style="white" floors={2} />
      <B p={[0, 0.82, -0.08]} s={[0.8, 0.06, 0.65]} m={mat('#2ec4b6', 0.5)} />
      <Cross p={[0, 0.58, 0.24]} s={0.2} />
      <B p={[0, 0.25, 0.3]} s={[0.4, 0.04, 0.2]} m={mat('#2ec4b6', 0.5)} />
      <Tree p={[0.35, 0.04, 0.35]} s={0.6} kind={1} />
    </group>
  )
}

export function School({ w, d }: BProps) {
  const roof = mat('#c0504d', 0.7)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#e3dccb', 0.95)} />
      {/* field + running track */}
      <B p={[0.65, 0.05, 0.2]} s={[1.4, 0.02, 1.3]} m={mat('#c4553f', 0.9)} />
      <B p={[0.65, 0.065, 0.2]} s={[1.2, 0.02, 1.1]} m={mat('#6fae55', 0.95)} />
      <mesh position={[0.65, 0.08, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.15, 0.17, 32]} /><meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* U-shaped blocks */}
      <Tower p={[-0.75, 0.04, -0.6]} s={[1.3, 1.0, 0.5]} style="warm" floors={3} tint="#ffe8c2" />
      <Tower p={[-1.15, 0.04, 0.15]} s={[0.5, 1.0, 1.1]} style="warm" floors={3} tint="#ffe8c2" />
      <Tower p={[-0.4, 0.04, 0.15]} s={[0.4, 0.7, 0.7]} style="warm" floors={2} tint="#ffe8c2" />
      <B p={[-0.75, 1.1, -0.6]} s={[1.36, 0.08, 0.56]} m={roof} />
      <B p={[-1.15, 1.1, 0.15]} s={[0.56, 0.08, 1.16]} m={roof} />
      <B p={[-0.4, 0.78, 0.15]} s={[0.46, 0.08, 0.76]} m={roof} />
      {/* clock tower */}
      <Tower p={[-0.15, 0.04, -0.62]} s={[0.25, 1.5, 0.25]} style="warm" floors={4} tint="#ffe8c2" />
      <mesh position={[-0.15, 1.7, -0.62]} castShadow material={roof}><coneGeometry args={[0.2, 0.3, 4]} /></mesh>
      <Label text="SCHOOL" p={[-0.75, 0.85, -0.34]} w={0.7} size={0.1} bg="#264653" />
      <Cyl p={[-0.2, 0.5, 0.75]} r={0.012} h={1} m={mat('#dddddd', 0.3, 0.8)} seg={6} />
      <B p={[-0.1, 0.92, 0.75]} s={[0.2, 0.12, 0.01]} m={mat('#e63946')} />
    </group>
  )
}

export function Police() {
  const blue = mat('#1d3557', 0.6)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[0.92, 0.04, 0.92]} m={mat('#cfd4d9', 0.95)} />
      <Tower p={[0, 0.04, -0.1]} s={[0.8, 0.9, 0.6]} style="concrete" floors={3} tint="#e6ecf2" />
      <B p={[0, 0.98, -0.1]} s={[0.84, 0.08, 0.64]} m={blue} />
      <B p={[0, 0.3, 0.22]} s={[0.5, 0.05, 0.12]} m={blue} />
      <Label text="POLICE" p={[0, 0.75, 0.21]} w={0.5} size={0.08} bg="#1d3557" />
      <group position={[0.25, 0.04, 0.35]}>
        <B p={[0, 0.06, 0]} s={[0.22, 0.09, 0.11]} m={mat('#ffffff', 0.3)} round={0.02} />
        <B p={[0, 0.12, 0]} s={[0.06, 0.025, 0.08]} m={glow('#3a86ff', 3)} />
      </group>
    </group>
  )
}

export function FireStation({ w }: BProps) {
  const red = mat('#d62828', 0.55)
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, 0.92]} m={mat('#cfc9c0', 0.95)} />
      <Tower p={[-0.15, 0.04, -0.05]} s={[1.4, 0.75, 0.7]} style="brick" floors={2} />
      {[-0.6, -0.15, 0.3].map((x) => <B key={x} p={[x, 0.22, 0.31]} s={[0.36, 0.36, 0.02]} m={red} />)}
      <B p={[-0.15, 0.82, -0.05]} s={[1.46, 0.08, 0.76]} m={red} />
      <Tower p={[0.75, 0.04, -0.2]} s={[0.3, 1.6, 0.3]} style="brick" floors={5} />
      <B p={[0.75, 1.7, -0.2]} s={[0.36, 0.08, 0.36]} m={red} />
      <Label text="FIRE" p={[-0.15, 0.6, 0.31]} w={0.5} size={0.09} bg="#d62828" />
      <group position={[0.55, 0.04, 0.35]}>
        <B p={[0, 0.07, 0]} s={[0.32, 0.12, 0.13]} m={red} round={0.02} />
        <B p={[0.02, 0.15, 0]} s={[0.25, 0.02, 0.04]} m={mat('#cccccc', 0.3, 0.8)} />
      </group>
    </group>
  )
}

export function Library({ w, d }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#ddd6c6', 0.95)} />
      <Tower p={[-0.15, 0.04, -0.2]} s={[1.3, 0.8, 1.1]} style="glass" floors={3} tint="#e6f2ef" />
      {/* cantilevered timber box */}
      <B p={[0.15, 1.1, -0.1]} s={[1.4, 0.5, 0.9]} m={mat('#b07d4f', 0.7)} round={0.03} />
      {[...Array(10)].map((_, i) => <B key={i} p={[-0.5 + i * 0.145, 1.1, 0.36]} s={[0.03, 0.46, 0.02]} m={mat('#7a5233', 0.7)} />)}
      <B p={[0.15, 1.38, -0.1]} s={[1.3, 0.04, 0.8]} m={mat('#8cc36a', 0.9)} />
      <Label text="LIBRARY" p={[-0.15, 0.6, 0.36]} w={0.6} size={0.09} bg="#2a9d8f" />
      {[0.7, -0.75].map((x) => <Tree key={x} p={[x, 0.04, 0.7]} s={0.9} kind={x > 0 ? 3 : 1} />)}
      {[...Array(3)].map((_, i) => <B key={i} p={[0.3 + i * 0.15, 0.08, 0.72]} s={[0.1, 0.03, 0.05]} m={mat('#7a5233')} />)}
    </group>
  )
}

export function CommunityClub({ w, d, color = '#ff7a59' }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#e2dccb', 0.95)} />
      <Tower p={[-0.25, 0.04, -0.25]} s={[1.2, 0.9, 1.0]} style="warm" floors={3} tint="#fff0dc" />
      {/* swooping roof hall */}
      <mesh position={[0.45, 0.04, 0.3]} castShadow material={mat(color, 0.6)}>
        <cylinderGeometry args={[0.55, 0.55, 0.9, 24, 1, false, 0, Math.PI]} />
      </mesh>
      <B p={[0.45, 0.25, 0.3]} s={[0.9, 0.42, 0.9]} m={mat('#fff6e8', 0.6)} />
      <B p={[-0.25, 0.99, -0.25]} s={[1.25, 0.08, 1.05]} m={mat(color, 0.6)} />
      <Label text="COMMUNITY CLUB" p={[-0.25, 0.7, 0.26]} w={0.9} size={0.08} bg={color} />
      {/* basketball court */}
      <B p={[-0.45, 0.05, 0.62]} s={[0.8, 0.02, 0.4]} m={mat('#3d7ea6', 0.8)} />
      <Tree p={[0.85, 0.04, -0.75]} s={0.8} kind={0} />
    </group>
  )
}
