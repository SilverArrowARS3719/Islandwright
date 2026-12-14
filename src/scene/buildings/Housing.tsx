import { B, Cyl, Label, Tower, Tree, mat } from '../kit'
import type { BProps } from './types'

export function HDB({ w, d, color = '#e76f51', label }: BProps) {
  const W = w - 0.25, D = d * 0.42
  const H = 3.4
  const pillar = mat('#ece4d4', 0.8)
  const accent = mat(color, 0.6)
  return (
    <group>
      {/* plaza */}
      <B p={[0, 0.02, 0]} s={[w - 0.08, 0.04, d - 0.08]} m={mat('#d9d2c3', 0.95)} />
      {/* void deck pillars */}
      {[-1, -0.33, 0.33, 1].map((k) => [-1, 1].map((j) => (
        <B key={`${k}${j}`} p={[k * (W / 2 - 0.06), 0.16, j * (D / 2 - 0.06)]} s={[0.08, 0.28, 0.08]} m={pillar} />
      )))}
      <B p={[0, 0.06, 0]} s={[W * 0.4, 0.08, D * 0.3]} m={mat('#a8b5a0')} />
      {/* main slab */}
      <Tower p={[0, 0.3, 0]} s={[W, H - 0.3, D]} style="hdb" floors={12} />
      {/* colour band + roof */}
      <B p={[0, H + 0.06, 0]} s={[W + 0.04, 0.12, D + 0.04]} m={accent} />
      <B p={[0, 0.3 + (H - 0.3) / 2, D / 2 + 0.03]} s={[0.22, H - 0.3, 0.06]} m={accent} />
      <B p={[W * 0.3, H + 0.25, 0]} s={[0.35, 0.25, 0.3]} m={mat('#f0ebe0')} />
      <Cyl p={[-W * 0.3, H + 0.22, 0]} r={0.1} h={0.2} m={mat('#c9c3b5')} />
      {/* block number */}
      <Label text={label ?? 'BLK ' + (100 + Math.round(Math.abs(w * 37 + d * 13)))} p={[0, H - 0.25, D / 2 + 0.07]} w={0.5} size={0.09} bg={color} />
      {/* second wing */}
      <Tower p={[0, 0.3, -D * 0.85]} s={[W * 0.5, H - 0.9, D * 0.5]} style="hdb" floors={10} />
      <B p={[0, H - 0.55, -D * 0.85]} s={[W * 0.5 + 0.04, 0.1, D * 0.5 + 0.04]} m={accent} />
      <Tree p={[W / 2 - 0.1, 0, d / 2 - 0.2]} s={1.1} kind={1} />
      <Tree p={[-W / 2 + 0.15, 0, d / 2 - 0.22]} s={0.9} kind={0} />
    </group>
  )
}

export function Condo({ w, d, color = '#2ec4b6' }: BProps) {
  const accent = mat(color, 0.4, 0.2)
  return (
    <group>
      <B p={[0, 0.03, 0]} s={[w - 0.08, 0.06, d - 0.08]} m={mat('#e8e2d4', 0.9)} />
      {/* pool deck */}
      <B p={[0.35, 0.08, 0.45]} s={[0.9, 0.04, 0.55]} m={mat('#f6f1e6', 0.6)} />
      <B p={[0.35, 0.1, 0.45]} s={[0.8, 0.02, 0.42]} m={mat('#39b6d6', 0.05, 0.1, { transparent: true, opacity: 0.9 })} />
      {/* podium */}
      <B p={[-0.3, 0.25, -0.15]} s={[1.2, 0.4, 1.2]} m={mat('#efe9dd', 0.7)} round={0.04} />
      {/* towers */}
      <Tower p={[-0.45, 0.45, -0.35]} s={[0.7, 4.6, 0.7]} style="glass" floors={18} />
      <Tower p={[0.15, 0.45, -0.25]} s={[0.55, 3.4, 0.55]} style="glass" floors={13} />
      {[...Array(9)].map((_, i) => (
        <B key={i} p={[-0.45, 0.45 + 0.5 * (i + 1), 0.02]} s={[0.74, 0.03, 0.06]} m={accent} />
      ))}
      <B p={[-0.45, 5.1, -0.35]} s={[0.6, 0.12, 0.6]} m={accent} />
      <Tree p={[-0.45, 5.15, -0.35]} s={0.7} kind={3} />
      <B p={[0.15, 3.9, -0.25]} s={[0.58, 0.08, 0.58]} m={accent} />
      {[-0.7, 0.85].map((x) => <Tree key={x} p={[x, 0.05, 0.75]} s={0.9} kind={x > 0 ? 0 : 4} />)}
      {/* umbrellas */}
      {[0.05, 0.6].map((x) => (
        <group key={x} position={[x, 0.1, 0.78]}>
          <Cyl p={[0, 0.08, 0]} r={0.006} h={0.16} m={mat('#ffffff')} seg={5} />
          <mesh position={[0, 0.16, 0]} material={mat(color, 0.6)} castShadow><coneGeometry args={[0.09, 0.05, 8]} /></mesh>
        </group>
      ))}
    </group>
  )
}

export function Terrace({ w, d, color = '#f4a261' }: BProps) {
  const n = 3, uw = (w - 0.2) / n
  const colors = [color, '#a8dadc', '#ffd6a5']
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.06, 0.04, d - 0.06]} m={mat('#9cc77a', 0.95)} />
      {[...Array(n)].map((_, i) => {
        const x = -w / 2 + 0.1 + uw * (i + 0.5)
        return (
          <group key={i} position={[x, 0, -0.05]}>
            <Tower p={[0, 0.04, 0]} s={[uw - 0.04, 0.55, 0.55]} style="warm" floors={2} tint={colors[i]} />
            <mesh position={[0, 0.74, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mat('#a4473b', 0.8)}>
              <coneGeometry args={[0.45, 0.32, 4]} />
            </mesh>
            <B p={[0, 0.16, 0.3]} s={[0.12, 0.22, 0.03]} m={mat('#5b3a29')} />
            <B p={[0, 0.06, 0.38]} s={[uw - 0.08, 0.05, 0.02]} m={mat('#ffffff')} />
          </group>
        )
      })}
      <Tree p={[w / 2 - 0.12, 0, d / 2 - 0.12]} s={0.7} kind={4} />
    </group>
  )
}

export function Bungalow({ color = '#ffffff' }: BProps) {
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[0.92, 0.04, 0.92]} m={mat('#8fc36d', 0.95)} />
      <B p={[0, 0.05, 0.33]} s={[0.15, 0.02, 0.25]} m={mat('#d8cfbf')} />
      <Tower p={[0, 0.04, -0.08]} s={[0.55, 0.45, 0.45]} style="warm" floors={2} tint={color} />
      <B p={[0.18, 0.04 + 0.15, 0.17]} s={[0.25, 0.3, 0.12]} m={mat('#f6f1e7')} />
      <mesh position={[0, 0.66, -0.08]} rotation={[0, 0, 0]} castShadow material={mat('#5d6d7e', 0.7)}>
        <cylinderGeometry args={[0, 0.42, 0.28, 4, 1]} />
      </mesh>
      <B p={[-0.28, 0.08, 0.3]} s={[0.25, 0.04, 0.2]} m={mat('#3fa7c9', 0.1)} />
      <Tree p={[0.33, 0.03, 0.3]} s={0.75} kind={2} />
      {/* fence */}
      <B p={[0, 0.07, 0.45]} s={[0.9, 0.08, 0.02]} m={mat('#ffffff')} />
    </group>
  )
}
