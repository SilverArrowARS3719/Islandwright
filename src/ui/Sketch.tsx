import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { CUSTOM_ROLES, customDef, type CustomDesign } from '../game/catalog'
import { money, useGame } from '../game/store'
import { CustomBuilding } from '../scene/buildings/Custom'
import { PAD_GROUND, PAD_H, PAD_W } from '../game/sketch'

const PW = PAD_W, PH = PAD_H, GROUND = PAD_GROUND
const COLORS = ['#ffffff', '#f4ecdc', '#bde0fe', '#a7dbe8', '#ffd6a5', '#ffafcc', '#caffbf', '#e9c46a', '#e76f51', '#2a9d8f', '#6b4fd8', '#8d99ae']

export function Sketch() {
  const s = useGame()
  const pad = useRef<HTMLCanvasElement>(null)
  const [strokes, setStrokes] = useState<[number, number][][]>([])
  const drawing = useRef(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState('office')
  const [shape, setShape] = useState<CustomDesign['shape']>('block')
  const [material, setMaterial] = useState<CustomDesign['material']>('glass')
  const [color, setColor] = useState('#a7dbe8')
  const [size, setSize] = useState(2)
  const [height, setHeight] = useState(4)

  const design: CustomDesign | null = strokes.some((st) => st.length > 1) ? { id: 'preview', name, role, profile: [], strokes, shape, height, size, color, material } : null

  useEffect(() => {
    const g = pad.current?.getContext('2d')
    if (!g) return
    const dpr = window.devicePixelRatio || 1
    pad.current!.width = PW * dpr; pad.current!.height = PH * dpr
    g.scale(dpr, dpr)
    g.clearRect(0, 0, PW, PH)
    g.strokeStyle = 'rgba(29,39,51,.06)'; g.lineWidth = 1
    for (let x = 0; x < PW; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, PH); g.stroke() }
    for (let y = 0; y < PH; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(PW, y); g.stroke() }
    g.fillStyle = '#c9e2b3'; g.fillRect(0, GROUND, PW, PH - GROUND)
    g.strokeStyle = '#7fb069'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(PW, GROUND); g.stroke()
    if (!strokes.length) {
      g.fillStyle = 'rgba(29,39,51,.35)'; g.font = '500 14px Nunito'; g.textAlign = 'center'
      g.fillText('Draw your building from the side,', PW / 2, 160)
      g.fillText('standing on the grass. Closed shapes become', PW / 2, 182)
      g.fillText('walls, small boxes inside become windows.', PW / 2, 204)
    }
    g.strokeStyle = '#1d2733'; g.lineWidth = 3.5; g.lineCap = g.lineJoin = 'round'
    for (const st of strokes) { g.beginPath(); st.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
  }, [strokes])

  const at = (e: React.PointerEvent): [number, number] => {
    const r = pad.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * PW, Math.min(GROUND, ((e.clientY - r.top) / r.height) * PH)]
  }

  const example = () => {
    const path = (pts: [number, number][]) => pts.flatMap((p, i) => (i ? interp(pts[i - 1], p) : [p]))
    setStrokes([
      path([[70, GROUND], [70, 200], [50, 200], [150, 110], [250, 200], [230, 200], [230, GROUND]]),
      path([[230, 260], [300, 260], [300, GROUND]]),
      path([[100, 230], [140, 230], [140, 270], [100, 270], [100, 230]]),
      path([[165, 230], [205, 230], [205, 270], [165, 270], [165, 230]]),
      path([[135, GROUND], [135, 305], [165, 305], [165, GROUND]]),
    ])
  }

  const save = () => {
    if (!design) return
    const c: CustomDesign = { ...design, id: 'custom-' + Date.now().toString(36), name: name.trim() || 'My Building' }
    s.addCustom(c)
    s.set({ sketchOpen: false })
    s.setTool({ mode: 'place', defId: c.id })
    s.notify(`“${c.name}” added to My Designs — click the map to place it`)
  }
  const def = design ? customDef({ ...design, id: 'x' }) : null

  return (
    <div className="scrim">
      <div className="glass modal" style={{ width: 'min(1100px, calc(100vw - 32px))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div className="eyebrow">Sketch studio</div>
            <h2 style={{ fontSize: 26 }}>Draw it, and it gets built</h2>
          </div>
          <button className="close-x" onClick={() => s.set({ sketchOpen: false })} aria-label="Close">✕</button>
        </div>
        <div className="sketch">
          <div>
            <canvas
              ref={pad}
              className="pad"
              onPointerDown={(e) => { drawing.current = true; (e.target as HTMLElement).setPointerCapture(e.pointerId); setStrokes((st) => [...st, [at(e)]]) }}
              onPointerMove={(e) => { if (!drawing.current) return; const p = at(e); setStrokes((st) => [...st.slice(0, -1), [...st[st.length - 1], p]]) }}
              onPointerUp={() => (drawing.current = false)}
            />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn" onClick={() => setStrokes((st) => st.slice(0, -1))}>↶ Undo</button>
              <button className="btn" onClick={() => setStrokes([])}>Clear</button>
              <button className="btn" style={{ marginLeft: 'auto' }} onClick={example}>Try an example</button>
            </div>
          </div>
          <div className="preview">
            <Canvas shadows camera={{ position: [size * 2.2, height * 0.9 + 1, size * 2.6], fov: 40 }}>
              <ambientLight intensity={0.5} />
              <directionalLight position={[5, 8, 4]} intensity={2.2} castShadow />
              <Environment resolution={64} frames={1}>
                <Lightformer intensity={2} position={[0, 6, 0]} scale={[10, 10, 1]} rotation={[Math.PI / 2, 0, 0]} color="#fff4e0" />
                <Lightformer intensity={1} position={[6, 2, 4]} scale={[8, 3, 1]} color="#ffd2a1" />
              </Environment>
              <group position={[0, -height * 0.35, 0]}>
                {design && <CustomBuilding design={design} />}
                <ContactShadows position={[0, 0.01, 0]} scale={8} blur={2} opacity={0.45} />
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><circleGeometry args={[size * 1.4, 48]} /><meshStandardMaterial color="#9cc77a" /></mesh>
              </group>
              <OrbitControls autoRotate autoRotateSpeed={1.2} enablePan={false} />
            </Canvas>
          </div>
          <div>
            <div className="field"><label>Name</label><input className="txt" placeholder="My Building" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label>It works as…</label>
              <select className="txt" value={role} onChange={(e) => setRole(e.target.value)}>{CUSTOM_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
            </div>
            <div className="field"><label>Shape</label><div className="seg">{(['block', 'round'] as const).map((v) => <button key={v} className={shape === v ? 'on' : ''} onClick={() => setShape(v)}>{v === 'block' ? '▮ As drawn' : '◉ Spin it round'}</button>)}</div></div>
            <div className="field"><label>Material</label><div className="seg">{(['glass', 'concrete', 'brick'] as const).map((v) => <button key={v} className={material === v ? 'on' : ''} onClick={() => setMaterial(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div></div>
            <div className="field"><label>Colour</label><div className="swatches">{COLORS.map((c) => <button key={c} className={'sw' + (color === c ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />)}</div></div>
            <div className="field"><label>Footprint · {size}×{size} tiles</label><input type="range" min={1} max={3} value={size} onChange={(e) => setSize(+e.target.value)} /></div>
            <div className="field"><label>Stretch taller · {(height / 4).toFixed(2)}×</label><input type="range" min={2} max={12} step={0.5} value={height} onChange={(e) => setHeight(+e.target.value)} /></div>
            {def && <div className="sub" style={{ marginBottom: 10 }}>Cost {money(def.cost)}{def.residents ? ` · 🏠 ${def.residents}` : ''}{def.jobs ? ` · 💼 ${def.jobs}` : ''}</div>}
            <button className="done-btn" style={{ width: '100%' }} disabled={!design} onClick={save}>{design ? 'Build it →' : 'Draw something first'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function interp(a: [number, number], b: [number, number]): [number, number][] {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6))
  return [...Array(n)].map((_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n])
}
