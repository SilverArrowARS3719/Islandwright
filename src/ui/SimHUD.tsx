import { useEffect, useState } from 'react'
import { getDef } from '../game/catalog'
import { geminiFeedback, localFeedback } from '../game/feedback'
import { seasonIncome } from '../game/sim'
import { liveScores, useGame, type SeasonResult } from '../game/store'
import { clock } from '../scene/clock'

let pending: Promise<SeasonResult> | null = null

/** Locks in the layout, kicks off feedback generation and starts the animated year. */
export function startSeason() {
  const s = useGame.getState()
  const { stats, morale, rating } = liveScores(s)
  if (!stats.population) { s.notify('Build some homes next to roads first!'); return }
  const income = seasonIncome(stats, morale)
  const base = { season: s.season, rating, morale, stats, income }
  const local = (): SeasonResult => ({ ...base, ...localFeedback(stats, s.season, s.country), source: 'local' })
  pending = s.geminiKey
    ? Promise.race([
        (async (): Promise<SeasonResult> => {
          const counts: Record<string, number> = {}
          for (const p of s.placed) { const d = getDef(p.defId, s.customs); if (d) counts[d.name] = (counts[d.name] ?? 0) + 1 }
          const fb = await geminiFeedback(s.geminiKey, stats, s.season, s.country, morale, JSON.stringify(counts))
          return { ...base, ...fb, source: 'gemini' }
        })(),
        new Promise<SeasonResult>((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000)),
      ]).catch((e) => { console.warn('Gemini feedback failed, using local', e); return local() })
    : Promise.resolve(local())
  clock.elapsed = 0
  clock.speed = 1
  s.set({ tool: { ...s.tool, mode: 'select', defId: undefined }, selected: undefined })
  s.setPhase('simulate')
}

export function SimHUD() {
  const season = useGame((s) => s.season)
  const [p, setP] = useState(0)
  const [speed, setSpeed] = useState(1)
  const cine = useGame((s) => s.cinematic)
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    let raf = 0
    let finished = false
    const tick = () => {
      const k = Math.min(1, clock.elapsed / clock.duration)
      setP(k)
      if (k >= 1 && !finished) {
        finished = true
        setWaiting(true)
        ;(pending ?? Promise.reject()).then((r) => {
          useGame.getState().addResult(r)
          useGame.getState().setPhase('review')
          clock.t = 0.36
        })
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.min(11, Math.floor(p * 12))]
  return (
    <div className="glass simhud">
      <div className="prog">
        <div className="prog-t"><b>Year {season} · {month}</b><span>{waiting ? 'Collecting citizen feedback…' : 'Citizens are living in your city'}</span></div>
        <div className="pbar"><i style={{ width: `${p * 100}%` }} /></div>
      </div>
      <div className="speed">
        {[1, 2, 4].map((v) => <button key={v} className={speed === v ? 'on' : ''} onClick={() => { clock.speed = v; setSpeed(v) }}>{v}×</button>)}
        <button className={cine ? 'on' : ''} onClick={() => useGame.getState().set({ cinematic: !cine })} title="Cinematic camera: tours the city" aria-label="Cinematic camera">🎬</button>
        <button title="Skip to end" onClick={() => { clock.elapsed = clock.duration }}>⏭</button>
      </div>
    </div>
  )
}

export function WalkHUD() {
  return (
    <div className="glass walkhud">
      <span>🚶 Creator mode</span>
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk · <kbd>Shift</kbd> run · drag to look (up too) · scroll to zoom · <kbd>V</kbd> first person</span>
      <button className="btn primary" onClick={() => useGame.getState().setPhase('build')}>Back to design <kbd style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>Esc</kbd></button>
    </div>
  )
}
