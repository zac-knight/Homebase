import { demoEvents, isExtension, kv, loadBookmarks } from './platform'
import { PALETTES, styleFor } from './themes'
import { DEFAULT_SETTINGS, type Settings, type UsageEvent } from './types'

const MAX_EVENTS = 20_000

export async function getSettings(): Promise<Settings> {
  const stored = await kv.get<Partial<Settings>>('settings', {})
  // Switches an installed copy to the winter theme, once.
  if (isExtension && !stored.winterApplied) {
    Object.assign(stored, { ...styleFor('winter'), palette: 'winter', accent: null, winterApplied: true })
    await kv.set('settings', stored)
  }
  // And to the theme's own animation, once.
  if (isExtension && !stored.liveApplied) {
    Object.assign(stored, { background: 'live', liveApplied: true })
    await kv.set('settings', stored)
  }
  // A theme that no longer exists falls back to the default one.
  if (stored.palette && !PALETTES.some((p) => p.id === stored.palette)) stored.palette = DEFAULT_SETTINGS.palette
  return { ...DEFAULT_SETTINGS, ...stored }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch }
  await kv.set('settings', next)
  return next
}

export async function getEvents(): Promise<UsageEvent[]> {
  const stored = await kv.get<UsageEvent[] | null>('events', null)
  if (stored) return stored
  if (isExtension) return []
  const seeded = demoEvents(await loadBookmarks())
  await kv.set('events', seeded)
  return seeded
}

// Writes are chained so two events logged in the same tick cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve()

export function logEvent(event: Omit<UsageEvent, 'id' | 'ts' | 'hour' | 'dow'>): Promise<UsageEvent> {
  const now = new Date()
  const full: UsageEvent = { ...event, id: crypto.randomUUID(), ts: now.getTime(), hour: now.getHours(), dow: now.getDay() }
  const write = queue.then(async () => {
    const events = await getEvents()
    events.push(full)
    await kv.set('events', events.length > MAX_EVENTS ? events.slice(-MAX_EVENTS) : events)
    return full
  })
  queue = write.catch(() => {})
  return write
}

export const getFavourites = () => kv.get<string[]>('favourites', [])
export const setFavourites = (ids: string[]) => kv.set('favourites', ids)
export const getFolderOrder = () => kv.get<string[]>('folderOrder', [])
export const setFolderOrder = (ids: string[]) => kv.set('folderOrder', ids)
/** Where each folder sits on the grid: folder id to slot number, counted left to right, top to bottom. */
export const getFolderSlots = () => kv.get<Record<string, number>>('folderSlots', {})
export const setFolderSlots = (slots: Record<string, number>) => kv.set('folderSlots', slots)
