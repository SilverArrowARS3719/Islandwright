import { useState } from 'react'
import { useGame } from '../game/store'

export function Settings() {
  const s = useGame()
  const [key, setKey] = useState(s.geminiKey)
  const [sure, setSure] = useState(false)
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && s.set({ settingsOpen: false })}>
      <div className="glass modal" style={{ width: 'min(480px, calc(100vw - 32px))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 24 }}>Settings</h2>
          <button className="close-x" onClick={() => s.set({ settingsOpen: false })} aria-label="Close">✕</button>
        </div>
        <div className="section-t">AI citizens (optional)</div>
        <p className="sub" style={{ lineHeight: 1.5, marginTop: 0 }}>Paste a Google Gemini API key and your citizens' yearly comments get written by Gemini. Without a key, comments come from the built-in engine. The key stays in this browser only.</p>
        <input className="txt" type="password" placeholder="Gemini API key" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" />
        <div className="section-t">Graphics</div>
        <div className="seg">
          {(['high', 'low'] as const).map((q) => <button key={q} className={s.quality === q ? 'on' : ''} onClick={() => s.set({ quality: q })}>{q === 'high' ? 'Beautiful' : 'Fast'}</button>)}
        </div>
        <div className="foot">
          <button className="btn danger" onClick={() => (sure ? s.reset() : setSure(true))}>{sure ? 'Yes, delete my city' : 'Restart game'}</button>
          {sure && <button className="btn" onClick={() => setSure(false)}>Cancel</button>}
          <button className="btn primary" onClick={() => { s.set({ geminiKey: key.trim(), settingsOpen: false }); s.notify(key.trim() ? 'Gemini citizens enabled' : 'Using built-in citizens') }}>Save</button>
        </div>
      </div>
    </div>
  )
}
