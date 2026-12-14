import { create } from 'zustand'

/** Building id -> rendered 3D thumbnail (data URL), filled in by <Thumbnailer/>. */
export const thumbs = new Map<string, string>()
export const useThumbs = create<{ v: number; done: boolean }>(() => ({ v: 0, done: false }))
