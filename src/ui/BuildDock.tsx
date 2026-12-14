import { useState } from 'react'
import { BASE_DEFS, CATEGORIES, customDef, type BuildingDef, type Category } from '../game/catalog'
import { money, useGame } from '../game/store'
import { thumbs, useThumbs } from './thumbs'
import { startSeason } from './SimHUD'
import { STYLE_SETS } from '../scene/buildings/Styles'

/** Strip of 10 style thumbnails for one building type. */
export function StylePicker({ id, value, onPick }: { id: string; value: number; onPick: (v: number) => void }) {
  useThumbs((s) => s.v)
  const set = STYLE_SETS[id]
  if (!set) return null
  return (
    <div className="styles">
      {set.map((st, v) => {
        const t = thumbs.get(`${id}#${v}`)
        return (
          <button key={v} className={'style' + (v === value ? ' on' : '')} onClick={() => onPick(v)} title={st.name}>
            {t ? <img src={t} alt="" /> : <span>{v + 1}</span>}
            <small>{st.name}</small>
          </button>
        )
      })}
    </div>
  )
}

export function Icon({ def }: { def: BuildingDef }) {
  useThumbs((s) => s.v)
  const t = thumbs.get(def.id)
  return <div className="ic">{t ? <img src={t} alt="" /> : def.icon}</div>
}

export function BuildDock() {
  const s = useGame()
  const [cat, setCat] = useState<Category>('housing')
  const [hover, setHover] = useState<BuildingDef | null>(null)
  const items = cat === 'custom' ? s.customs.map(customDef) : Object.values(BASE_DEFS).filter((d) => d.category === cat)
  const mode = s.tool.mode

  const pick = (d: BuildingDef) => {
    if (mode === 'place' && s.tool.defId === d.id) s.setTool({ mode: 'select', defId: undefined })
    else s.setTool({ mode: 'place', defId: d.id, variant: 0 })
  }

  return (
    <div className="glass dock">
      {hover && (
        <div className="glass tip">
          <b>{hover.name}</b> · {hover.desc}
          {hover.residents ? ` · 🏠 ${hover.residents}` : ''}{hover.jobs ? ` · 💼 ${hover.jobs}` : ''}
        </div>
      )}
      {mode === 'place' && s.tool.defId && STYLE_SETS[s.tool.defId] && (
        <div className="glass style-bar">
          <div className="style-t">Pick a style · <b>{STYLE_SETS[s.tool.defId][s.tool.variant].name}</b></div>
          <StylePicker id={s.tool.defId} value={s.tool.variant} onPick={(v) => s.setTool({ variant: v })} />
        </div>
      )}
      <div className="dock-head">
        {CATEGORIES.map((c) => (
          <button key={c.id} className={'tab' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>
            <span>{c.icon}</span>{c.label}
          </button>
        ))}
        <div className="tools">
          <button className={'tool' + (mode === 'select' ? ' on' : '')} onClick={() => s.setTool({ mode: 'select', defId: undefined })} title="Select (Esc)">👆 Select</button>
          <button className="tool" onClick={() => s.setTool({ rot: (s.tool.rot + 1) % 4 })} title="Rotate (R)">↻ Rotate</button>
          <button className={'tool danger' + (mode === 'bulldoze' ? ' on' : '')} onClick={() => s.setTool({ mode: mode === 'bulldoze' ? 'select' : 'bulldoze', defId: undefined })} title="Demolish (50% refund)">🧨 Demolish</button>
          <button className="tool" onClick={() => s.set({ sketchOpen: true })}>✏️ Sketch</button>
          <button className="tool" onClick={() => s.setPhase('walk')} title="Walk around as a person">🚶 Walk</button>
          <button className="done-btn" onClick={startSeason}>Done · Run Year {s.season}</button>
        </div>
      </div>
      <div className="cards">
        {items.length === 0 && <div className="hint">No designs yet. Hit <b>✏️ Sketch</b> to draw your own building — it appears here.</div>}
        {items.map((d) => (
          <button
            key={d.id}
            className={'card' + (s.tool.defId === d.id && mode === 'place' ? ' on' : '') + (!s.unlimited && d.cost > s.budget ? ' poor' : '')}
            onClick={() => pick(d)}
            onMouseEnter={() => setHover(d)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="sz">{d.size[0]}×{d.size[1]}</span>
            <Icon def={d} />
            <div className="nm">{d.name}</div>
            <div className="cost">{money(d.cost)}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
