import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getDef, tilesOf, type CustomDesign, type Placed } from './catalog'
import { computeMorale, computeRating, computeStats, type Stats } from './sim'
import { makeIsland, newSeed } from './island'
import type { Comment } from './feedback'

export type Phase = 'setup' | 'build' | 'walk' | 'simulate' | 'review' | 'final'
export type ToolMode = 'select' | 'place' | 'bulldoze'

export interface SeasonResult {
  season: number
  rating: number
  morale: number
  stats: Stats
  income: number
  comments: Comment[]
  suggestions: string[]
  source: 'gemini' | 'local'
}

interface State {
  phase: Phase
  country: string
  team: string
  teamColor: string
  teamColor2: string
  islandSeed: number
  unlimited: boolean
  placed: Placed[]
  customs: CustomDesign[]
  budget: number
  season: number
  results: SeasonResult[]
  tool: { mode: ToolMode; defId?: string; rot: number; variant: number }
  selected?: string
  geminiKey: string
  quality: 'high' | 'low'
  cinematic: boolean
  sketchOpen: boolean
  settingsOpen: boolean
  toast?: { text: string; id: number }
  // actions
  start: (c: { country: string; team: string; teamColor: string; teamColor2: string; islandSeed: number; unlimited: boolean }) => void
  setPhase: (p: Phase) => void
  setTool: (t: Partial<State['tool']>) => void
  select: (uid?: string) => void
  canPlace: (defId: string, x: number, z: number, rot: number) => boolean
  place: (defId: string, x: number, z: number, rot: number, quiet?: boolean) => boolean
  remove: (uid: string) => void
  swap: (uid: string, defId: string) => void
  update: (uid: string, patch: Partial<Placed>) => void
  addCustom: (c: CustomDesign) => void
  addResult: (r: SeasonResult) => void
  nextSeason: () => void
  set: (p: Partial<State>) => void
  notify: (text: string) => void
  reset: () => void
}

export const START_BUDGET = 25000 // $25M in $k
const uid = () => Math.random().toString(36).slice(2, 10)

const initial = {
  phase: 'setup' as Phase,
  country: '',
  team: '',
  teamColor: '#e63946',
  teamColor2: '#ffffff',
  islandSeed: newSeed(),
  unlimited: true,
  placed: [] as Placed[],
  customs: [] as CustomDesign[],
  budget: START_BUDGET,
  season: 1,
  results: [] as SeasonResult[],
  tool: { mode: 'select' as ToolMode, rot: 0, variant: 0 },
  selected: undefined,
  sketchOpen: false,
  settingsOpen: false,
}

export const money = (k: number) => (Math.abs(k) >= 1000 ? `$${(k / 1000).toFixed(Math.abs(k) >= 100000 ? 0 : 1)}M` : `$${k}k`)

export const useGame = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      geminiKey: '',
      quality: 'high',
      cinematic: true,
      start: (c) => set({ ...initial, customs: get().customs, ...c, phase: 'build', budget: START_BUDGET }),
      setPhase: (phase) => set({ phase, selected: undefined }),
      setTool: (t) => set((s) => ({ tool: { ...s.tool, ...(t.defId && t.defId !== s.tool.defId ? { variant: 0 } : {}), ...t }, selected: t.mode && t.mode !== 'select' ? undefined : s.selected })),
      select: (selected) => set({ selected }),
      canPlace: (defId, x, z, rot) => {
        const s = get()
        const def = getDef(defId, s.customs)
        if (!def) return false
        const isl = makeIsland(s.islandSeed)
        const taken = occupied(s.placed, s.customs)
        const onWater = def.id === 'bridge'
        return tilesOf({ x, z, rot }, def).every(([tx, tz]) => !taken.has(`${tx},${tz}`) && (onWater ? isl.water(tx, tz) : isl.buildable(tx, tz)))
      },
      place: (defId, x, z, rot, quiet) => {
        const s = get()
        const def = getDef(defId, s.customs)
        if (!def || !s.canPlace(defId, x, z, rot)) return false
        if (!s.unlimited && def.cost > s.budget) { if (!quiet) s.notify('Not enough budget for ' + def.name); return false }
        set({ placed: [...s.placed, { uid: uid(), defId, x, z, rot, variant: s.tool.defId === defId ? s.tool.variant : 0 }], budget: s.budget - def.cost })
        return true
      },
      remove: (id) => {
        const s = get()
        const p = s.placed.find((q) => q.uid === id)
        if (!p) return
        const def = getDef(p.defId, s.customs)
        set({ placed: s.placed.filter((q) => q.uid !== id), budget: s.budget + Math.round((def?.cost ?? 0) * 0.5), selected: undefined })
      },
      swap: (id, defId) => {
        const s = get()
        const p = s.placed.find((q) => q.uid === id)
        const oldDef = p && getDef(p.defId, s.customs)
        const def = getDef(defId, s.customs)
        if (!p || !def || !oldDef) return
        const others = s.placed.filter((q) => q.uid !== id)
        const isl = makeIsland(s.islandSeed)
        const taken = occupied(others, s.customs)
        const fits = tilesOf(p, def).every(([tx, tz]) => isl.buildable(tx, tz) && !taken.has(`${tx},${tz}`))
        if (!fits) { s.notify(`${def.name} doesn't fit here`); return }
        const delta = def.cost - Math.round(oldDef.cost * 0.5)
        if (!s.unlimited && delta > s.budget) { s.notify('Not enough budget to swap'); return }
        set({ placed: [...others, { ...p, defId, color: undefined, variant: 0 }], budget: s.budget - delta })
      },
      update: (id, patch) => set((s) => ({ placed: s.placed.map((q) => (q.uid === id ? { ...q, ...patch } : q)) })),
      addCustom: (c) => set((s) => ({ customs: [...s.customs.filter((x) => x.id !== c.id), c] })),
      addResult: (r) => set((s) => ({ results: [...s.results.filter((x) => x.season !== r.season), r], budget: s.budget + r.income })),
      nextSeason: () => set((s) => ({ season: s.season + 1, phase: 'build', selected: undefined })),
      set: (p) => set(p),
      notify: (text) => set({ toast: { text, id: Date.now() } }),
      reset: () => set({ ...initial, islandSeed: newSeed() }),
    }),
    {
      name: 'skyline-save-v2',
      partialize: (s) => ({
        phase: s.phase === 'simulate' || s.phase === 'walk' ? 'build' : s.phase,
        country: s.country, team: s.team, teamColor: s.teamColor, teamColor2: s.teamColor2, islandSeed: s.islandSeed, unlimited: s.unlimited,
        placed: s.placed, customs: s.customs, budget: s.budget, season: s.season, results: s.results,
        geminiKey: s.geminiKey, quality: s.quality, cinematic: s.cinematic,
      }),
    },
  ),
)

export function occupied(placed: Placed[], customs: CustomDesign[]) {
  const m = new Map<string, string>()
  for (const p of placed) {
    const def = getDef(p.defId, customs)
    if (def) for (const [x, z] of tilesOf(p, def)) m.set(`${x},${z}`, p.uid)
  }
  return m
}

export function resolved(placed: Placed[], customs: CustomDesign[]) {
  return placed.flatMap((p) => {
    const def = getDef(p.defId, customs)
    return def ? [{ p, def }] : []
  })
}

/** Live projection for the current layout. */
export function liveScores(s: Pick<State, 'placed' | 'customs' | 'season' | 'budget'> & { unlimited?: boolean }) {
  const stats = computeStats(resolved(s.placed, s.customs), s.season)
  const morale = computeMorale(stats)
  return { stats, morale, rating: computeRating(stats, morale, s.unlimited ? 0 : s.budget) }
}
