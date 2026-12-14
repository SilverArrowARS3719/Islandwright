import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Part = { geo: THREE.BufferGeometry; mat: THREE.Material; shadow: boolean }
const cache = new Map<string, Part[]>()
const KEEP = ['position', 'normal', 'uv']

function split(mesh: THREE.Mesh, m: THREE.Matrix4): { geo: THREE.BufferGeometry; mat: THREE.Material }[] {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
  for (const name of Object.keys(src.attributes)) if (!KEEP.includes(name)) src.deleteAttribute(name)
  if (!src.attributes.uv) src.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2))
  if (!src.attributes.normal) src.computeVertexNormals()
  src.applyMatrix4(m)
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  if (!Array.isArray(mesh.material) || !src.groups.length) { src.clearGroups(); return [{ geo: src, mat: mats[0] }] }
  return src.groups.map((g) => {
    const sub = new THREE.BufferGeometry()
    for (const name of KEEP) {
      const a = src.attributes[name] as THREE.BufferAttribute
      sub.setAttribute(name, new THREE.BufferAttribute((a.array as Float32Array).slice(g.start * a.itemSize, (g.start + g.count) * a.itemSize), a.itemSize))
    }
    return { geo: sub, mat: mats[g.materialIndex ?? 0] }
  })
}

function bake(root: THREE.Object3D): Part[] {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const shadow = new Map<THREE.Material, boolean>()
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || !o.visible) return
    const m = inv.clone().multiply(mesh.matrixWorld)
    for (const { geo, mat } of split(mesh, m)) {
      if (!groups.has(mat)) groups.set(mat, [])
      groups.get(mat)!.push(geo)
      shadow.set(mat, (shadow.get(mat) ?? false) || mesh.castShadow)
    }
  })
  const out: Part[] = []
  for (const [mat, geos] of groups) {
    const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (geo) { geo.computeBoundingSphere(); out.push({ geo, mat, shadow: !!shadow.get(mat) && !(mat as THREE.MeshStandardMaterial).transparent }) }
  }
  return out
}

/** Renders children once, merges every mesh into one draw call per material, then caches by key. */
export function Baked({ k, children }: { k: string; children: ReactNode }) {
  const [parts, setParts] = useState(() => cache.get(k))
  const ref = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const hit = cache.get(k)
    if (hit) { setParts(hit); return }
    if (!ref.current) return
    const p = bake(ref.current)
    cache.set(k, p)
    setParts(p)
  }, [k])
  if (parts && cache.get(k) === parts) return (
    <group>
      {parts.map((p, i) => <mesh key={i} geometry={p.geo} material={p.mat} castShadow={p.shadow} receiveShadow />)}
    </group>
  )
  return <group ref={ref}>{children}</group>
}
