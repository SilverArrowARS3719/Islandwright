import { money, useGame, type SeasonResult } from '../game/store'
import { NEED_LABEL, NEEDS, SEASONS, finalScore, gradeTitle } from '../game/sim'
import { solidColor } from './HUD'

function Ring({ value, label }: { value: number; label: string }) {
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg width="118" height="118">
        <circle cx="59" cy="59" r={r} stroke="rgba(29,39,51,.08)" strokeWidth="10" fill="none" />
        <circle cx="59" cy="59" r={r} stroke={solidColor(value)} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="v"><div>{value}<small>{label}</small></div></div>
    </div>
  )
}

export function RatingChart({ results }: { results: SeasonResult[] }) {
  const W = 420, H = 150, pad = 26
  const x = (i: number) => pad + (i * (W - pad * 2)) / (SEASONS - 1)
  const y = (v: number) => H - 20 - (v / 100) * (H - 46)
  const line = (key: 'rating' | 'morale') => results.map((r, i) => `${i ? 'L' : 'M'}${x(r.season - 1)},${y(r[key])}`).join(' ')
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Designer rating and morale by year">
      {[0, 50, 100].map((v) => <g key={v}><line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} stroke="rgba(29,39,51,.08)" /><text x={4} y={y(v) + 4} fontSize="10" fill="#8592a0">{v}</text></g>)}
      {[...Array(SEASONS)].map((_, i) => <text key={i} x={x(i)} y={H - 4} fontSize="10" fill="#8592a0" textAnchor="middle">Y{i + 1}</text>)}
      <path d={line('morale')} fill="none" stroke="#ffc94d" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" />
      <path d={line('rating')} fill="none" stroke="#6b4fd8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {results.map((r) => <circle key={r.season} cx={x(r.season - 1)} cy={y(r.rating)} r="4.5" fill="#fff" stroke="#6b4fd8" strokeWidth="2.5" />)}
      <g fontSize="10.5" fontWeight="600"><circle cx={W - 175} cy={12} r={4} fill="#6b4fd8" /><text x={W - 167} y={15.5} fill="#4a5868">Designer rating</text><circle cx={W - 62} cy={12} r={4} fill="#ffc94d" /><text x={W - 54} y={15.5} fill="#4a5868">Morale</text></g>
    </svg>
  )
}

const AV = ['#ff7a59', '#19b3a4', '#6b4fd8', '#f5a524', '#457b9d', '#e5484d', '#30a46c']
const MOOD = { happy: '😊', neutral: '😐', angry: '😠' }

export function Comments({ r }: { r: SeasonResult }) {
  return (
    <div className="comments">
      {r.comments.map((c, i) => (
        <div className="cm" key={i} style={{ animationDelay: `${i * 70}ms` }}>
          <div className="av" style={{ background: AV[i % AV.length] }}>{c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
          <div>
            <div className="who">{MOOD[c.mood]} {c.name}<small>{c.age} · {c.job}</small></div>
            <p>“{c.text}”</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function SeasonReview() {
  const s = useGame()
  const r = s.results[s.results.length - 1]
  if (!r) return null
  const prev = s.results[s.results.length - 2]
  const delta = prev ? r.rating - prev.rating : 0
  const last = r.season >= SEASONS
  return (
    <div className="scrim">
      <div className="glass modal">
        <div className="review-top">
          <div>
            <div className="eyebrow">Year {r.season} report · {s.country}</div>
            <h1 style={{ fontSize: 32, marginTop: 6 }}>{r.rating >= 75 ? 'Your people love it!' : r.rating >= 55 ? 'A solid year.' : r.rating >= 35 ? 'Mixed reviews.' : 'Citizens are unhappy.'}</h1>
            <div className="big-score">
              <Ring value={r.rating} label="RATING" />
              <Ring value={r.morale} label="MORALE" />
              {prev && <span className={'delta ' + (delta >= 0 ? 'up' : 'down')}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}</span>}
            </div>
            <div className="grid-stats">
              <div className="gs"><span>People</span><b>{r.stats.population.toLocaleString()}</b></div>
              <div className="gs"><span>Employed</span><b>{Math.round(r.stats.employment * 100)}%</b></div>
              <div className="gs"><span>Traffic</span><b>{r.stats.congestion < 0.2 ? 'Smooth' : r.stats.congestion < 0.5 ? 'Busy' : 'Jammed'}</b></div>
              <div className="gs"><span>Income</span><b style={{ color: r.income < 0 ? 'var(--red)' : 'var(--green)' }}>{r.income >= 0 ? '+' : ''}{money(r.income)}</b></div>
            </div>
          </div>
          <div>
            <div className="section-t" style={{ marginTop: 0 }}>Your designer rating chart</div>
            <RatingChart results={s.results} />
            <div className="section-t">What would help</div>
            <ul className="sugg">{r.suggestions.length ? r.suggestions.map((t, i) => <li key={i}>{t}</li>) : <li>Keep it up — your city covers its citizens’ needs.</li>}</ul>
          </div>
        </div>
        <div className="section-t" style={{ marginTop: 22 }}>What citizens are saying {r.source === 'gemini' && <span className="tag">AI citizens · Gemini</span>}</div>
        <Comments r={r} />
        <div className="section-t">Needs coverage</div>
        <div className="grid-stats">
          {NEEDS.map((n) => <div className="gs" key={n}><span>{NEED_LABEL[n]}</span><b style={{ color: solidColor(r.stats.coverage[n] * 100) }}>{Math.round(r.stats.coverage[n] * 100)}%</b></div>)}
        </div>
        <div className="foot">
          <span className="sub">{last ? 'That was your final year.' : `Next year demand rises. You can add, remove, swap or change anything.`}</span>
          {last
            ? <button className="done-btn" onClick={() => s.setPhase('final')}>See my final verdict →</button>
            : <button className="done-btn" onClick={s.nextSeason}>Remodel for Year {r.season + 1} →</button>}
        </div>
      </div>
    </div>
  )
}

export function FinalReport() {
  const s = useGame()
  const score = finalScore(s.results.map((r) => r.rating))
  const best = [...s.results].sort((a, b) => b.rating - a.rating)[0]
  const all = s.results.flatMap((r) => r.comments)
  const loved = all.filter((c) => c.mood === 'happy').slice(-3)
  const hated = all.filter((c) => c.mood === 'angry').slice(-3)
  const avgMorale = Math.round(s.results.reduce((a, r) => a + r.morale, 0) / Math.max(1, s.results.length))
  return (
    <div className="scrim">
      <div className="glass modal">
        <div className="final-hero">
          <div className="eyebrow">{s.country} · 10 years later</div>
          <div className="score">{score}</div>
          <h2>{gradeTitle(score)}</h2>
          <p className="sub" style={{ fontSize: 14, marginTop: 6 }}>Final designer score out of 100 · average morale {avgMorale} · best year was Year {best?.season} ({best?.rating})</p>
        </div>
        <RatingChart results={s.results} />
        <div className="review-top" style={{ marginTop: 14 }}>
          <div>
            <div className="section-t">What people loved</div>
            <Comments r={{ ...s.results[0], comments: loved.length ? loved : [{ name: 'The People', age: 0, job: 'Citizens', mood: 'neutral', text: 'We hope the next designer listens more.' }] }} />
          </div>
          <div>
            <div className="section-t">What people complained about</div>
            <Comments r={{ ...s.results[0], comments: hated.length ? hated : [{ name: 'The People', age: 0, job: 'Citizens', mood: 'happy', text: 'Honestly? Hardly anything. Thank you!' }] }} />
          </div>
        </div>
        <div className="foot">
          <button className="btn" onClick={() => s.setPhase('review')}>← Back</button>
          <button className="done-btn" onClick={s.reset}>Build a new nation</button>
        </div>
      </div>
    </div>
  )
}
