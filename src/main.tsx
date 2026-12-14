import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(<App />)

// dev-only handle for quick play-testing from the console
if (import.meta.env.DEV) import('./game/store').then((m) => ((window as unknown as { game: unknown }).game = m.useGame))
