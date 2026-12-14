import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MapControls, Sky, Stars } from '@react-three/drei'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGame } from '../game/store'
import { GRID, centerOf, getDef, isRoad } from '../game/catalog'
import { crowdProbe } from './Agents'
import { City } from './City'
import { Placement } from './Placement'
import { facadeMats } from './kit'
import { Terrain } from './Terrain'
import { streetLightMat } from './buildings/Infra'
import { Agents } from './Agents'
import { Avatar } from './Avatar'
import { clock } from './clock'


function DayNight() {
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sky = useRef<any>(null)
  const { scene } = useThree()
  const sunPos = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const a = (clock.t - 0.25) * Math.PI * 2 // 0 at sunrise
    const elev = Math.sin(a)
    sunPos.set(Math.cos(a) * 60, Math.max(elev, -0.3) * 55 + 4, 35)
    const day = THREE.MathUtils.smoothstep(elev, -0.12, 0.25)
    clock.night = 1 - day
    if (sun.current) {
      sun.current.position.copy(sunPos)
      sun.current.intensity = 0.12 + day * 2.1
      const warm = THREE.MathUtils.smoothstep(elev, 0, 0.6)
      sun.current.color.setRGB(1, 0.72 + warm * 0.22, 0.5 + warm * 0.38)
      if (day < 0.05) sun.current.color.set('#8fa6ff')
    }
    if (hemi.current) hemi.current.intensity = 0.12 + day * 0.32
    sky.current?.material?.uniforms?.sunPosition?.value.copy(sunPos)
    scene.environmentIntensity = 0.15 + day * 0.4
    const n = clock.night
    for (const m of facadeMats) m.emissiveIntensity = n * 1.6
    streetLightMat.emissiveIntensity = 0.2 + n * 4
  })
  return (
    <>
      <Sky ref={sky} distance={4500} sunPosition={[50, 20, 35]} turbidity={6} rayleigh={1.6} mieCoefficient={0.006} mieDirectionalG={0.85} />
      <Stars radius={300} depth={60} count={2500} factor={6} fade speed={0.5} />
      <hemisphereLight ref={hemi} args={['#fff1dc', '#5a7d4f', 0.6]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[50, 20, 35]}
        intensity={2.4}
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={1}
        shadow-camera-far={160}
      />
    </>
  )
}

function Effects() {
  const quality = useGame((s) => s.quality)
  if (quality === 'low') return (
    <EffectComposer multisampling={0}>
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  )
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.6} quality="medium" halfRes />
      <Bloom intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={0.14} hue={0} />
      <BrightnessContrast brightness={0.02} contrast={0.1} />
      <Vignette darkness={0.42} offset={0.3} />
      <SMAA />
    </EffectComposer>
  )
}

function Controls() {
  const phase = useGame((s) => s.phase)
  const mode = useGame((s) => s.tool.mode)
  const camera = useThree((t) => t.camera)
  // coming back from walk mode: lift the camera back to an overview
  useEffect(() => { if (phase !== 'walk' && camera.position.y < 4) camera.position.set(24, 28, 32) }, [phase, camera])
  const cine = useGame((s) => s.cinematic) && phase === 'simulate'
  if (phase === 'walk') return null
  const placing = mode !== 'select'
  return (
    <>
    {cine && <CineCam />}
    <MapControls
      makeDefault
      enabled={!cine}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={90}
      maxPolarAngle={1.3}
      minPolarAngle={0.25}
      mouseButtons={{ LEFT: placing ? (undefined as any) : THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE }}
      screenSpacePanning={false}
    />
    </>
  )
}

/** During the simulated year the camera tours the city: slow orbits and push-ins on random streets and buildings. */
function CineCam() {
  const placed = useGame((s) => s.placed)
  const { camera, controls } = useThree() as unknown as { camera: THREE.Camera; controls: { target: THREE.Vector3 } | null }
  const shot = useRef({ t: 99, len: 7, target: new THREE.Vector3(), r0: 6, r1: 3, h0: 3, h1: 1.2, a0: 0, a1: 1, follow: -1 })
  const sights = useMemo(() => placed.filter((p) => !isRoad(p.defId) && p.defId !== 'tree'), [placed])
  const look = useRef(new THREE.Vector3().copy(controls?.target ?? new THREE.Vector3()))
  const want = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05), s = shot.current
    s.t += dt
    if (s.t > s.len && sights.length) {
      // shot list: follow a citizen down the street (close), push in on a building, or a wide establishing orbit
      const roll = Math.random()
      const who = roll < 0.45 ? crowdProbe.pick() : -1
      const wide = roll > 0.8
      s.follow = who
      let reach = 1
      if (who < 0) {
        const p = sights[Math.floor(Math.random() * sights.length)]
        const def = getDef(p.defId, useGame.getState().customs)
        const [cx, cz] = def ? centerOf(p, def) : [p.x + 0.5, p.z + 0.5]
        s.target.set(cx - GRID / 2, 0.3, cz - GRID / 2)
        reach = def ? Math.max(...def.size) * 0.8 : 1 // stay outside the building
      }
      s.t = 0; s.len = 6 + Math.random() * 4
      if (who >= 0) { s.r0 = 1.4; s.r1 = 0.7; s.h0 = 0.7; s.h1 = 0.3 }
      else {
        s.r0 = wide ? 16 : reach + 4 + Math.random() * 3; s.r1 = wide ? 11 : reach + 1.2 + Math.random() * 1.2
        s.h0 = wide ? 10 : 2 + Math.random() * 2; s.h1 = wide ? 7 : 0.6 + Math.random() * 0.8
      }
      s.a0 = Math.random() * Math.PI * 2; s.a1 = s.a0 + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6)
    }
    if (s.follow >= 0) {
      const q = crowdProbe.pos(s.follow)
      if (q) s.target.set(q[0], q[1] + 0.1, q[2]); else s.t = s.len // they went indoors: next shot
    }
    const k = THREE.MathUtils.smootherstep(s.t / s.len, 0, 1)
    const a = THREE.MathUtils.lerp(s.a0, s.a1, k), r = THREE.MathUtils.lerp(s.r0, s.r1, k), h = THREE.MathUtils.lerp(s.h0, s.h1, k)
    want.set(s.target.x + Math.sin(a) * r, h, s.target.z + Math.cos(a) * r)
    const ease = s.t < 1.2 ? 0.035 : 0.12 // glide between shots instead of cutting
    camera.position.lerp(want, ease)
    look.current.lerp(s.target, ease)
    camera.lookAt(look.current)
    controls?.target.copy(look.current)
  })
  return null
}

function DevHandle() {
  const three = useThree()
  if (import.meta.env.DEV) (window as unknown as { three: unknown }).three = three
  return null
}

export function World() {
  const phase = useGame((s) => s.phase)
  const quality = useGame((s) => s.quality)
  const building = phase === 'build'
  return (
    <Canvas
      shadows="soft"
      dpr={quality === 'high' ? [1, 2] : 1}
      camera={{ position: [36, 40, 44], fov: 34, near: 0.1, far: 2000 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#cfe6f2']} />
      <fog attach="fog" args={['#d9e6ea', 140, 480]} />
      <DayNight />
      <DevHandle />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} position={[0, 10, 0]} scale={[30, 30, 1]} rotation={[Math.PI / 2, 0, 0]} color="#fff4e0" />
        <Lightformer intensity={1.2} position={[20, 4, 10]} scale={[20, 6, 1]} color="#ffd2a1" />
        <Lightformer intensity={0.8} position={[-20, 4, -10]} scale={[20, 6, 1]} color="#a9d4ff" />
      </Environment>
      <Terrain showGrid={building} />
      {phase !== 'setup' && <City />}
      {building && <Placement />}
      {(phase === 'simulate' || phase === 'walk' || phase === 'review') && <Agents />}
      {phase === 'walk' && <Avatar />}
      <Controls />
      <Effects />
    </Canvas>
  )
}
