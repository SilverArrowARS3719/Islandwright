import { useState } from 'react'
import { useGame } from '../game/store'
import { newSeed } from '../game/island'
import { Flag } from './HUD'

const COLORS = ['#e63946', '#ff7a59', '#ffc94d', '#2a9d8f', '#19b3a4', '#457b9d', '#1d3557', '#6b4fd8', '#ff8fab', '#ffffff', '#111111', '#30a46c']

export function Setup() {
  const start = useGame((s) => s.start)
  const seed = useGame((s) => s.islandSeed)
  const [unlimited, setUnlimited] = useState(true)
  const [country, setCountry] = useState('')
  const [team, setTeam] = useState('')
  const [c1, setC1] = useState('#e63946')
  const [c2, setC2] = useState('#ffffff')
  const name = country.trim() || 'Republic of Isla'
  return (
    <div className="setup">
      <div className="glass setup-card">
        <div className="brand"><div className="brand-mark" />ISLANDWRIGHT · Nation Builder</div>
        <h1>Your island.<br />Your rules.</h1>
        <p className="lead">An empty island is yours to shape. Plan homes, hospitals, schools and stadiums, then watch your people live there for 10 years and tell you what they think.</p>
        <div className="field">
          <label htmlFor="country">Name your country</label>
          <input id="country" className="txt" placeholder="Republic of Isla" value={country} maxLength={28} onChange={(e) => setCountry(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="team">National football team</label>
          <input id="team" className="txt" placeholder={`${name.split(' ').pop()} United`} value={team} maxLength={18} onChange={(e) => setTeam(e.target.value)} />
        </div>
        <div className="field">
          <label>Flag & team colours</label>
          <div className="row" style={{ alignItems: 'center' }}>
            <Flag a={c1} b={c2} />
            <div>
              <div className="swatches" style={{ marginBottom: 6 }}>{COLORS.map((c) => <button key={c} className={'sw' + (c1 === c ? ' on' : '')} style={{ background: c }} onClick={() => setC1(c)} aria-label={'Primary ' + c} />)}</div>
              <div className="swatches">{COLORS.map((c) => <button key={c} className={'sw' + (c2 === c ? ' on' : '')} style={{ background: c }} onClick={() => setC2(c)} aria-label={'Secondary ' + c} />)}</div>
            </div>
          </div>
        </div>
        <div className="field">
          <label>Your land</label>
          <div className="row">
            <button className="btn" style={{ flex: 1 }} onClick={() => useGame.getState().set({ islandSeed: newSeed() })}>🎲 New island shape</button>
            <div className="seg" style={{ flex: 1.3 }}>
              <button className={unlimited ? 'on' : ''} onClick={() => setUnlimited(true)}>∞ Unlimited</button>
              <button className={!unlimited ? 'on' : ''} onClick={() => setUnlimited(false)}>$25M budget</button>
            </div>
          </div>
        </div>
        <button className="done-btn" style={{ width: '100%', marginTop: 6 }} onClick={() => start({ country: name, team: team.trim() || `${name.split(' ').pop()} United`, teamColor: c1, teamColor2: c2, islandSeed: seed, unlimited })}>
          Found {name} →
        </button>
        <div className="steps">
          <div><b>1 · Design</b>Place buildings, sketch your own, walk around.</div>
          <div><b>2 · Live</b>Press Done and watch a year go by.</div>
          <div><b>3 · Improve</b>Read feedback, remodel, repeat ×10.</div>
        </div>
      </div>
    </div>
  )
}
