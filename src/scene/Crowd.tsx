import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'

/**
 * Instanced articulated people, ~1.7 m tall at city scale (one storey = 0.28 units = 3 m).
 * Each person is 7 parts so legs and arms really swing as they walk.
 */
export const H = 0.16
const HIP = 0.078, SHOULDER = 0.128
const geo = {
  torso: new THREE.CapsuleGeometry(0.017, 0.03, 3, 8).scale(1.15, 1, 0.75),
  head: new THREE.SphereGeometry(0.0135, 10, 8),
  hair: new THREE.SphereGeometry(0.0142, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
  leg: new THREE.CapsuleGeometry(0.0075, 0.06, 2, 6).translate(0, -0.037, 0),
  arm: new THREE.CapsuleGeometry(0.0058, 0.044, 2, 6).translate(0, -0.026, 0),
}
const SHIRTS = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#e9c46a', '#8338ec', '#ff006e', '#3a86ff', '#ffffff', '#06d6a0', '#ef476f', '#118ab2', '#fefae0', '#ffb4a2']
const PANTS = ['#1d3557', '#343a40', '#6c757d', '#3d405b', '#a98467', '#264653', '#f1faee']
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#d4a373']
const HAIR = ['#2b2118', '#1a1a1a', '#5a3825', '#a0522d', '#d9b38c', '#777777']

export interface CrowdApi {
  /** set person i: position, heading, walk phase (radians) and whether they are moving */
  set(i: number, x: number, y: number, z: number, heading: number, phase: number, moving: boolean, sitting?: boolean): void
  hide(i: number): void
  commit(count: number): void
}

const m4 = new THREE.Matrix4(), root = new THREE.Matrix4(), part = new THREE.Matrix4(), rot = new THREE.Matrix4()
const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1)
const hidden = new THREE.Matrix4().makeScale(0, 0, 0)

export const Crowd = forwardRef<CrowdApi, { max: number }>(function Crowd({ max }, ref) {
  const torso = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null), hair = useRef<THREE.InstancedMesh>(null)
  const legs = useRef<THREE.InstancedMesh>(null), arms = useRef<THREE.InstancedMesh>(null)
  const colored = useRef(false)
  const colorize = () => {
    if (colored.current || !torso.current) return
    const c = new THREE.Color()
    for (let i = 0; i < max; i++) {
      const shirt = SHIRTS[(i * 7) % SHIRTS.length], pants = PANTS[(i * 3) % PANTS.length]
      torso.current.setColorAt(i, c.set(shirt))
      head.current!.setColorAt(i, c.set(SKIN[(i * 5) % SKIN.length]))
      hair.current!.setColorAt(i, c.set(HAIR[(i * 11) % HAIR.length]))
      for (const k of [0, 1]) { legs.current!.setColorAt(i * 2 + k, c.set(pants)); arms.current!.setColorAt(i * 2 + k, c.set(shirt)) }
    }
    colored.current = true
  }
  useImperativeHandle(ref, () => ({
    set(i, x, y, z, heading, phase, moving, sitting) {
      colorize()
      q.setFromAxisAngle(up, heading)
      root.compose(new THREE.Vector3(x, y, z), q, one)
      const s = moving ? Math.sin(phase) * 0.6 : 0
      const bob = moving ? Math.abs(Math.cos(phase)) * 0.004 : 0
      const sit = sitting ? -0.035 : 0
      part.makeTranslation(0, 0.103 + bob + sit, 0); torso.current!.setMatrixAt(i, m4.multiplyMatrices(root, part))
      part.makeTranslation(0, 0.146 + bob + sit, 0.001); head.current!.setMatrixAt(i, m4.multiplyMatrices(root, part))
      part.makeTranslation(0, 0.149 + bob + sit, -0.001); hair.current!.setMatrixAt(i, m4.multiplyMatrices(root, part))
      for (const k of [0, 1]) {
        const side = k ? 1 : -1
        rot.makeRotationX(sitting ? -1.45 : side * s)
        part.makeTranslation(side * 0.0095, HIP + bob + sit, 0).multiply(rot)
        legs.current!.setMatrixAt(i * 2 + k, m4.multiplyMatrices(root, part))
        rot.makeRotationX(sitting ? -0.5 : -side * s * 0.9)
        part.makeTranslation(side * 0.024, SHOULDER - 0.004 + bob + sit, 0).multiply(rot)
        arms.current!.setMatrixAt(i * 2 + k, m4.multiplyMatrices(root, part))
      }
    },
    hide(i) {
      for (const mesh of [torso, head, hair]) mesh.current!.setMatrixAt(i, hidden)
      for (const k of [0, 1]) { legs.current!.setMatrixAt(i * 2 + k, hidden); arms.current!.setMatrixAt(i * 2 + k, hidden) }
    },
    commit(count) {
      for (const mesh of [torso, head, hair]) { mesh.current!.count = count; mesh.current!.instanceMatrix.needsUpdate = true; if (mesh.current!.instanceColor) mesh.current!.instanceColor.needsUpdate = true }
      for (const mesh of [legs, arms]) { mesh.current!.count = count * 2; mesh.current!.instanceMatrix.needsUpdate = true; if (mesh.current!.instanceColor) mesh.current!.instanceColor.needsUpdate = true }
    },
  }))
  const mats = useMemo(() => ({ cloth: new THREE.MeshStandardMaterial({ roughness: 0.75 }), skin: new THREE.MeshStandardMaterial({ roughness: 0.55 }), hair: new THREE.MeshStandardMaterial({ roughness: 0.9 }) }), [])
  return (
    <group>
      <instancedMesh ref={torso} args={[geo.torso, mats.cloth, max]} castShadow frustumCulled={false} />
      <instancedMesh ref={head} args={[geo.head, mats.skin, max]} castShadow frustumCulled={false} />
      <instancedMesh ref={hair} args={[geo.hair, mats.hair, max]} frustumCulled={false} />
      <instancedMesh ref={legs} args={[geo.leg, mats.cloth, max * 2]} castShadow frustumCulled={false} />
      <instancedMesh ref={arms} args={[geo.arm, mats.cloth, max * 2]} frustumCulled={false} />
    </group>
  )
})
