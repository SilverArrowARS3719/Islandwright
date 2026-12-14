import { useGame } from './game/store'
import { World } from './scene/World'
import { BuildDock } from './ui/BuildDock'
import { NeedsPanel, Toast, TopBar } from './ui/HUD'
import { Inspector } from './ui/Inspector'
import { FinalReport, SeasonReview } from './ui/Review'
import { Settings } from './ui/Settings'
import { Setup } from './ui/Setup'
import { SimHUD, WalkHUD } from './ui/SimHUD'
import { Sketch } from './ui/Sketch'
import { Thumbnailer } from './ui/Thumbnailer'

export default function App() {
  const phase = useGame((s) => s.phase)
  const season = useGame((s) => s.season)
  const sketchOpen = useGame((s) => s.sketchOpen)
  const settingsOpen = useGame((s) => s.settingsOpen)
  return (
    <div className="app">
      <World />
      <Thumbnailer />
      <div className="ui">
        {phase === 'setup' && <Setup />}
        {phase !== 'setup' && <TopBar />}
        {phase === 'build' && <>{season > 1 && <NeedsPanel />}<BuildDock /><Inspector /></>}
        {phase === 'simulate' && <>{season > 1 && <NeedsPanel />}<SimHUD /></>}
        {phase === 'walk' && <WalkHUD />}
        {phase === 'review' && <SeasonReview />}
        {phase === 'final' && <FinalReport />}
        {sketchOpen && phase === 'build' && <Sketch />}
        {settingsOpen && <Settings />}
        <Toast />
      </div>
    </div>
  )
}
