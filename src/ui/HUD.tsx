import { useEffect, useMemo, useState } from 'react'
import { liveScores, money, useGame } from '../game/store'
import { NEED_LABEL, NEEDS, SEASONS } from '../game/sim'
import type { Need } from '../game/catalog'

export const scoreColor = (v: number) =>
  v < 35 ? 'linear-gradient(90deg,#e5484d,#f2735b)' : v < 60 ? 'linear-gradient(90deg,#f5a524,#ffc94d)' : v < 80 ? 'linear-gradient(90deg,#3fb97a,#8bd17c)' : 'linear-gradient(90deg,#19b3a4,#5be3c6)'
export const solidColor = (v: number) => (v < 35 ? '#e5484d' : v < 60 ? '#f5a524' : v < 80 ? '#30a46c' : '#19b3a4')

export function useLive() {
  const placed = useGame((s) => s.placed)
  const customs = useGame((s) => s.customs)
  const season = useGame((s) => s.season)
  const budget = useGame((s) => s.budget)
  const unlimited = useGame((s) => s.unlimited)
  return useMemo(() => liveScores({ placed, customs, season, budget, unlimited }), [placed, customs, season, budget, unlimited])
}

export function Meter({ label, value, tip }: { label: string; value: number; tip?: string }) {
  return (
    <div className="meter" title={tip}>
      <span>{label}</span>
      <div className="track"><div className="fill" style={{ width: `${value}%`, background: scoreColor(value) }} /></div>
      <b>{value}</b>
    </div>
  )
}

export function Flag({ a, b }: { a: string; b: string }) {
  return <div className="flag"><div style={{ background: a }} /><div style={{ background: b }} /></div>
}

export function TopBar() {
  const s = useGame()
  const { stats, morale, rating } = useLive()
  const last = s.results[s.results.length - 1]
  const showRating = s.phase === 'review' && last ? last.rating : rating
  const showMorale = s.phase === 'review' && last ? last.morale : morale
  return (
    <div className="topbar">
      <div className="glass chip">
        <Flag a={s.teamColor} b={s.teamColor2} />
        <div>
          <div className="country">{s.country}</div>
          <div className="sub">Year {Math.min(s.season, SEASONS)} of {SEASONS} · {s.phase === 'build' ? 'Design mode' : s.phase === 'walk' ? 'Exploring' : s.phase === 'simulate' ? 'Living…' : 'Review'}</div>
        </div>
      </div>
      <div className="glass stats">
        <div className="stat"><span>Budget</span><b style={{ color: !s.unlimited && s.budget < 0 ? 'var(--red)' : undefined }}>{s.unlimited ? '∞ Unlimited' : money(s.budget)}</b></div>
        <div className="stat"><span>Population</span><b>{stats.population.toLocaleString()}</b></div>
        <div className="stat" title="Housing demand grows every year"><span>Homes / demand</span><b style={{ color: stats.housingCapacity < stats.demand ? 'var(--red)' : undefined }}>{stats.housingCapacity.toLocaleString()} / {stats.demand.toLocaleString()}</b></div>
        <div className="stat"><span>Jobs</span><b>{stats.jobs.toLocaleString()}</b></div>
      </div>
      <div className="spacer" />
      <div className="glass meters">
        <Meter label="Designer Rating" value={showRating} tip="Your score as a city designer (happiness + smart planning)" />
        <Meter label="Morale" value={showMorale} tip="How happy citizens are" />
      </div>
      <button className="glass icon-btn" title="Settings" aria-label="Settings" onClick={() => s.set({ settingsOpen: true })}>⚙️</button>
    </div>
  )
}

const NEED_ICON: Record<Need, string> = { health: '🏥', education: '🏫', safety: '🚓', fun: '🎡', shopping: '🛍️', food: '🍜', transit: '🚌', green: '🌳' }

export function NeedsPanel() {
  const { stats } = useLive()
  const [open, setOpen] = useState(true)
  const alerts: { t: string; ok?: boolean }[] = []
  if (!stats.population) alerts.push({ t: 'Start with roads, then homes next to them.' })
  if (stats.unconnected) alerts.push({ t: `${stats.unconnected} building(s) not touching a road` })
  if (stats.population && stats.power < 1) alerts.push({ t: `Power at ${Math.round(stats.power * 100)}% — build a power source` })
  if (stats.population && stats.water < 1) alerts.push({ t: `Water at ${Math.round(stats.water * 100)}% — build Water Works` })
  if (stats.housingCapacity < stats.demand) alerts.push({ t: `${(stats.demand - stats.housingCapacity).toLocaleString()} people waiting for homes` })
  if (stats.population && stats.employment < 0.8) alerts.push({ t: `Only ${Math.round(stats.employment * 100)}% employed — add jobs` })
  if (stats.congestion > 0.3) alerts.push({ t: 'Traffic is building up' })
  if (stats.pollution > 0.1) alerts.push({ t: `${Math.round(stats.pollution * 100)}% of homes breathe smoke` })
  if (stats.population && !alerts.length) alerts.push({ t: 'Citizens are content. Nice work!', ok: true })
  return (
    <div className="glass needs">
      <h3>City needs <button className="close-x" style={{ width: 26, height: 26, fontSize: 12 }} onClick={() => setOpen(!open)} aria-label="Toggle">{open ? '–' : '+'}</button></h3>
      {open && <>
        {NEEDS.map((n) => {
          const v = Math.round(stats.coverage[n] * 100)
          return (
            <div className="need" key={n}>
              <span>{NEED_ICON[n]}</span>
              <div>{NEED_LABEL[n]}<div className="bar"><i style={{ width: `${v}%`, background: solidColor(v) }} /></div></div>
              <em>{v}%</em>
            </div>
          )
        })}
        <div className="alerts">{alerts.slice(0, 4).map((a, i) => <div key={i} className={'alert' + (a.ok ? ' ok' : '')}>{a.t}</div>)}</div>
      </>}
    </div>
  )
}

export function Toast() {
  const toast = useGame((s) => s.toast)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toast) return
    setShow(true)
    const id = setTimeout(() => setShow(false), 2200)
    return () => clearTimeout(id)
  }, [toast])
  if (!show || !toast) return null
  return <div className="glass toast" key={toast.id}>{toast.text}</div>
}
