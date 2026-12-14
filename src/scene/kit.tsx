import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'

// ---------- shared, cached materials ----------
const matCache = new Map<string, THREE.MeshStandardMaterial>()
export function mat(color: string, rough = 0.85, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = `${color}|${rough}|${metal}|${JSON.stringify(extra)}`
  let m = matCache.get(key)
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); matCache.set(key, m) }
  return m
}
export const glow = (color: string, intensity = 2) => mat(color, 0.4, 0, { emissive: new THREE.Color(color), emissiveIntensity: intensity, toneMapped: false })

// ---------- procedural facade textures (windows that glow at night) ----------
export type FacadeStyle = 'hdb' | 'glass' | 'office' | 'white' | 'brick' | 'warm' | 'concrete' | 'shop'
interface StyleSpec { base: string; win: string; frame: string; cols: number; rows: number; ledge?: string; vertical?: boolean; lit: number }
const STYLES: Record<FacadeStyle, StyleSpec> = {
  hdb: { base: '#f4ecdc', win: '#41536a', frame: '#d9cdb5', cols: 6, rows: 4, ledge: '#e0d3bb', lit: 0.65 },
  glass: { base: '#7fb7c9', win: '#4b8aa6', frame: '#c8e6ee', cols: 4, rows: 4, lit: 0.55 },
  office: { base: '#2c4a5e', win: '#3f6d86', frame: '#9fc3d3', cols: 8, rows: 4, vertical: true, lit: 0.7 },
  white: { base: '#f7f7f4', win: '#5f8aa3', frame: '#e3e3dd', cols: 6, rows: 3, ledge: '#ececea', lit: 0.8 },
  brick: { base: '#b8664a', win: '#38404a', frame: '#e9dcc8', cols: 4, rows: 3, lit: 0.6 },
  warm: { base: '#efd9b4', win: '#4a5a6b', frame: '#fff4df', cols: 4, rows: 3, lit: 0.7 },
  concrete: { base: '#c9c6bf', win: '#4f5d6a', frame: '#b6b2aa', cols: 5, rows: 3, lit: 0.5 },
  shop: { base: '#fff1d6', win: '#3e5363', frame: '#ffffff', cols: 3, rows: 2, lit: 0.85 },
}

const texCache = new Map<string, { map: THREE.Texture; emissive: THREE.Texture }>()
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647) }

function facadeTextures(style: FacadeStyle) {
  const hit = texCache.get(style)
  if (hit) return hit
  const s = STYLES[style]
  const N = 256
  const c = document.createElement('canvas'); c.width = c.height = N
  const e = document.createElement('canvas'); e.width = e.height = N
  const g = c.getContext('2d')!, ge = e.getContext('2d')!
  g.fillStyle = s.base; g.fillRect(0, 0, N, N)
  ge.fillStyle = '#000'; ge.fillRect(0, 0, N, N)
  const cw = N / s.cols, rh = N / s.rows
  const r = rng(style.length * 977 + 13)
  for (let y = 0; y < s.rows; y++) {
    if (s.ledge) { g.fillStyle = s.ledge; g.fillRect(0, y * rh + rh - 10, N, 8) }
    for (let x = 0; x < s.cols; x++) {
      const px = x * cw, py = y * rh
      const mx = s.vertical ? 3 : cw * 0.18, my = s.vertical ? 4 : rh * 0.2
      g.fillStyle = s.frame; g.fillRect(px + mx - 3, py + my - 3, cw - 2 * mx + 6, rh - 2 * my + 6)
      const grad = g.createLinearGradient(px, py, px + cw, py + rh)
      grad.addColorStop(0, s.win); grad.addColorStop(1, shade(s.win, 0.25))
      g.fillStyle = grad; g.fillRect(px + mx, py + my, cw - 2 * mx, rh - 2 * my)
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(px + mx, py + my, (cw - 2 * mx) * 0.35, rh - 2 * my)
      if (r() < s.lit) {
        const warm = r() < 0.75
        ge.fillStyle = warm ? `hsl(${38 + r() * 10},95%,${55 + r() * 15}%)` : `hsl(195,70%,${60 + r() * 15}%)`
        ge.fillRect(px + mx, py + my, cw - 2 * mx, rh - 2 * my)
      }
    }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const emissive = new THREE.CanvasTexture(e); emissive.colorSpace = THREE.SRGBColorSpace
  for (const t of [map, emissive]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8 }
  const out = { map, emissive }
  texCache.set(style, out)
  return out
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex); c.offsetHSL(0, 0, -amt * 0.5); return '#' + c.getHexString()
}

/** All facade materials — their emissive is driven by time of day. */
export const facadeMats = new Set<THREE.MeshStandardMaterial>()
const facCache = new Map<string, THREE.MeshStandardMaterial>()
export function facade(style: FacadeStyle, rx: number, ry: number, tint?: string) {
  const key = `${style}|${rx.toFixed(2)}|${ry.toFixed(2)}|${tint ?? ''}`
  let m = facCache.get(key)
  if (!m) {
    const { map, emissive } = facadeTextures(style)
    const mp = map.clone(); mp.repeat.set(rx, ry); mp.needsUpdate = true
    const em = emissive.clone(); em.repeat.set(rx, ry); em.needsUpdate = true
    const glass = style === 'glass' || style === 'office'
    m = new THREE.MeshStandardMaterial({
      map: mp, emissiveMap: em, emissive: new THREE.Color('#ffd28a'), emissiveIntensity: 0,
      roughness: glass ? 0.18 : 0.8, metalness: glass ? 0.55 : 0.02, color: tint ?? '#ffffff', envMapIntensity: glass ? 1.4 : 0.6,
    })
    facCache.set(key, m); facadeMats.add(m)
  }
  return m
}

// ---------- primitives ----------
type V3 = [number, number, number]
export function B({ p = [0, 0, 0], s, m, r, round, children }: { p?: V3; s: V3; m: THREE.Material; r?: V3; round?: number; children?: ReactNode }) {
  if (round) return (
    <RoundedBox args={s} radius={round} smoothness={3} position={p} rotation={r} material={m} castShadow receiveShadow>{children}</RoundedBox>
  )
  return (
    <mesh position={p} rotation={r} material={m} castShadow receiveShadow>
      <boxGeometry args={s} />
      {children}
    </mesh>
  )
}

/** A box sitting on y=base with facade on all sides (texture repeat derived from size). */
export function Tower({ p = [0, 0, 0], s, style, floors, tint, cap }: { p?: V3; s: V3; style: FacadeStyle; floors: number; tint?: string; cap?: string }) {
  const [w, h, d] = s
  const st = STYLES[style]
  const ry = floors / st.rows
  const side = (len: number) => facade(style, Math.max(1, Math.round((len * 3.2) / st.cols * 2) / 2), ry, tint)
  const topM = mat(cap ?? '#d8d2c6', 0.9)
  const mats = [side(d), side(d), topM, topM, side(w), side(w)]
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} material={mats} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  )
}

export function Cyl({ p = [0, 0, 0], r = 0.1, r2, h, m, seg = 20, rot }: { p?: V3; r?: number; r2?: number; h: number; m: THREE.Material; seg?: number; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} material={m} castShadow receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
    </mesh>
  )
}

const leafColors = ['#5f9e4f', '#6fae55', '#4f8f45', '#7dbb5f', '#8cc36a']
export function Tree({ p = [0, 0, 0], s = 1, kind = 0 }: { p?: V3; s?: number; kind?: number }) {
  const leaf = mat(leafColors[kind % leafColors.length], 0.9, 0, { flatShading: true })
  const trunk = mat('#8a6446', 0.9)
  if (kind % 3 === 2) // pine
    return (
      <group position={p} scale={s}>
        <Cyl p={[0, 0.08, 0]} r={0.025} h={0.16} m={trunk} seg={6} />
        <mesh position={[0, 0.3, 0]} material={leaf} castShadow><coneGeometry args={[0.14, 0.32, 7]} /></mesh>
        <mesh position={[0, 0.45, 0]} material={leaf} castShadow><coneGeometry args={[0.1, 0.24, 7]} /></mesh>
      </group>
    )
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0.1, 0]} r={0.025} r2={0.018} h={0.2} m={trunk} seg={6} />
      <mesh position={[0, 0.3, 0]} material={leaf} castShadow><icosahedronGeometry args={[0.15, 1]} /></mesh>
      <mesh position={[0.07, 0.38, 0.03]} material={leaf} castShadow><icosahedronGeometry args={[0.1, 1]} /></mesh>
      <mesh position={[-0.06, 0.36, -0.05]} material={leaf} castShadow><icosahedronGeometry args={[0.09, 1]} /></mesh>
    </group>
  )
}

export function Label({ text, p, size = 0.12, color = '#fff', bg = '#e63946', w = 0.8 }: { text: string; p: V3; size?: number; color?: string; bg?: string; w?: number }) {
  // canvas-texture sign (cheap and crisp)
  const tex = signTexture(text, color, bg)
  return (
    <mesh position={p}>
      <planeGeometry args={[w, size * 1.6]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.6} toneMapped={false} />
    </mesh>
  )
}
const signCache = new Map<string, THREE.Texture>()
export function signTexture(text: string, color: string, bg: string) {
  const key = text + color + bg
  let t = signCache.get(key)
  if (!t) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 102
    const g = c.getContext('2d')!
    g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, 512, 102, 20); g.fill()
    g.fillStyle = color; g.font = '600 58px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(text.slice(0, 18), 256, 54)
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    signCache.set(key, t)
  }
  return t
}
