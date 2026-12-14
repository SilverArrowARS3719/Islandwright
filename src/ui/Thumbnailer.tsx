import { useLayoutEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { BASE_DEFS, ROADS } from '../game/catalog'
import { BuildingModel } from '../scene/City'
import { RoadTile } from '../scene/Roads'
import { STYLE_SETS } from '../scene/buildings/Styles'
import { thumbs, useThumbs } from './thumbs'

// every base building, then each style variant as `${id}#${v}`
const defs = [
  ...Object.values(BASE_DEFS).map((d) => ({ d, key: d.id, v: 0 })),
  ...Object.entries(STYLE_SETS).flatMap(([id, set]) => set.map((_, v) => ({ d: BASE_DEFS[id], key: `${id}#${v}`, v }))),
]

function Snapper() {
  const [i, setI] = useState(0)
  const group = useRef<THREE.Group>(null)
  const frames = useRef(0)
  const { gl, camera, scene } = useThree()
  const job = defs[i]
  const def = job?.d
  useLayoutEffect(() => {
    frames.current = 0
    if (!group.current) return
    const box = new THREE.Box3().setFromObject(group.current)
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
    const r = Math.max(size.x, size.y * 1.1, size.z) * 0.95 + 0.3
    camera.position.set(c.x + r * 1.1, c.y + r * 0.75, c.z + r * 1.25)
    camera.lookAt(c)
  }, [i, camera])
  useFrame(() => {
    if (!def) return
    if (++frames.current < 3) return
    gl.render(scene, camera)
    thumbs.set(job.key, gl.domElement.toDataURL('image/png'))
    if (i + 1 >= defs.length) useThumbs.setState({ v: i, done: true })
    else { if (i % 6 === 5) useThumbs.setState({ v: i }); setI(i + 1) }
  }, 1)
  if (!def) return null
  return (
    <group ref={group} key={job.key}>
      {ROADS.has(def.id) ? <RoadTile mask={3} kind={def.id as 'road'} hwMask={def.id === 'highway' ? 3 : 0} /> : <BuildingModel def={def} p={{ variant: job.v }} customs={[]} team="FC" />}
    </group>
  )
}

/** Renders each building once offscreen to make catalogue thumbnails. */
export function Thumbnailer() {
  const done = useThumbs((s) => s.done)
  if (done) return null
  return (
    <div style={{ position: 'fixed', left: -9999, top: 0, width: 192, height: 132 }} aria-hidden>
      <Canvas gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }} dpr={2} camera={{ fov: 30 }} frameloop="always" flat={false}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 8, 5]} intensity={2.4} color="#fff1dc" />
        <Environment resolution={64} frames={1}>
          <Lightformer intensity={2} position={[0, 6, 0]} scale={[10, 10, 1]} rotation={[Math.PI / 2, 0, 0]} color="#fff4e0" />
          <Lightformer intensity={1} position={[6, 2, 4]} scale={[8, 3, 1]} color="#ffd2a1" />
        </Environment>
        <Snapper />
      </Canvas>
    </div>
  )
}
