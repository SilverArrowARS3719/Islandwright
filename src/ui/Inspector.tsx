import { STYLE_SETS } from '../scene/buildings/Styles'
import { StylePicker } from './BuildDock'
import { Fragment } from 'react'
import { BASE_DEFS, customDef, getDef } from '../game/catalog'
import { money, useGame } from '../game/store'
import { NEED_LABEL } from '../game/sim'

const SWATCHES = ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#2ec4b6', '#457b9d', '#6b4fd8', '#ff8fab', '#e63946', '#ffffff', '#8d99ae', '#264653']

export function Inspector() {
  const s = useGame()
  const p = s.placed.find((q) => q.uid === s.selected)
  const def = p && getDef(p.defId, s.customs)
  if (!p || !def) return null
  const alts = [...Object.values(BASE_DEFS).filter((d) => d.category === def.category && d.id !== def.id && d.id !== 'road'), ...s.customs.map(customDef).filter((d) => d.id !== def.id && def.category === 'custom')]
  const services = Object.entries(def.services ?? {})
  return (
    <div className="glass inspector">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
        <h2><span>{def.icon}</span>{p.label || def.name}</h2>
        <button className="close-x" onClick={() => s.select(undefined)} aria-label="Close">✕</button>
      </div>
      <p>{def.desc}</p>
      <div className="kv">
        {def.residents ? <><span>Residents</span><b>{def.residents}</b></> : null}
        {def.jobs ? <><span>Jobs</span><b>{def.jobs}</b></> : null}
        {services.map(([k, v]) => <Fragment key={k}><span>{NEED_LABEL[k as keyof typeof NEED_LABEL]}</span><b>serves {v} · {def.radius} tiles</b></Fragment>)}
        {def.power ? <><span>Power</span><b>{def.power}</b></> : null}
        {def.water ? <><span>Water</span><b>{def.water}</b></> : null}
        {def.pollution ? <><span>Pollution</span><b style={{ color: 'var(--red)' }}>{def.pollution} tiles</b></> : null}
        <span>Upkeep</span><b>{money(def.upkeep)} / year</b>
      </div>

      <div className="section-t">Change colour</div>
      <div className="swatches">
        {SWATCHES.map((c) => <button key={c} className={'sw' + (p.color === c ? ' on' : '')} style={{ background: c }} onClick={() => s.update(p.uid, { color: c })} aria-label={c} />)}
      </div>

      <div className="section-t">Rename</div>
      <input className="txt" placeholder={def.name} value={p.label ?? ''} maxLength={18} onChange={(e) => s.update(p.uid, { label: e.target.value || undefined })} />

      {alts.length > 0 && <>
        {STYLE_SETS[p.defId] && <>
          <div className="section-t">Style · {STYLE_SETS[p.defId][p.variant ?? 0].name}</div>
          <StylePicker id={p.defId} value={p.variant ?? 0} onPick={(v) => s.update(p.uid, { variant: v })} />
        </>}
        <div className="section-t">Swap for</div>
        <div className="swap-list">
          {alts.map((a) => <button key={a.id} onClick={() => s.swap(p.uid, a.id)} title={money(a.cost)}><span>{a.icon}</span>{a.name}</button>)}
        </div>
      </>}

      <div className="section-t">Actions</div>
      <div className="row">
        <button className="btn" onClick={() => s.update(p.uid, { rot: (p.rot + 2) % 4 })}>↻ Turn around</button>
        <button className="btn danger" style={{ flex: 1 }} onClick={() => s.remove(p.uid)}>Demolish (+{money(Math.round(def.cost / 2))})</button>
      </div>
    </div>
  )
}
