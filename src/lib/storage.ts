import { isISODate } from './date'
import { defaultState, type AppState } from './state'

export const STORAGE_KEY = 'comeback.v1'
/** Keys an earlier "Daily Fit" version might have used. They are never deleted. */
const LEGACY_KEYS = ['dailyfit', 'daily-fit', 'dailyFit', 'daily_fit', 'dailyfit.v1']

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Merge saved data over the defaults so missing fields never crash the app. */
export function normalize(raw: unknown): AppState {
  const d = defaultState()
  if (!isObj(raw)) return d
  const r = raw as Partial<AppState>
  const s: AppState = {
    ...d,
    settings: { ...d.settings, ...(isObj(r.settings) ? r.settings : {}) },
    sessions: Array.isArray(r.sessions) ? r.sessions.filter((x) => isObj(x) && Array.isArray((x as { items?: unknown }).items)) : [],
    activeId: typeof r.activeId === 'string' ? r.activeId : undefined,
    memory: isObj(r.memory) ? (r.memory as AppState['memory']) : {},
    schedule: {
      ...d.schedule,
      ...(isObj(r.schedule) ? r.schedule : {}),
    },
    food: isObj(r.food) ? (r.food as AppState['food']) : {},
    water: isObj(r.water) ? (r.water as AppState['water']) : {},
    bodyWeight: isObj(r.bodyWeight) ? (r.bodyWeight as AppState['bodyWeight']) : {},
    checkins: Array.isArray(r.checkins) ? r.checkins.filter((c) => isObj(c) && isISODate((c as { date?: unknown }).date)) : [],
    pullup: { ...d.pullup, ...(isObj(r.pullup) ? r.pullup : {}) },
    pushup: { ...d.pushup, ...(isObj(r.pushup) ? r.pushup : {}) },
  }
  const sc = s.schedule
  if (!isObj(sc.moves)) sc.moves = {}
  if (!Array.isArray(sc.missed)) sc.missed = []
  if (!Array.isArray(sc.noGym)) sc.noGym = []
  if (!Array.isArray(sc.short)) sc.short = []
  if (!isObj(sc.added)) sc.added = {}
  if (!Array.isArray(s.pullup.passes)) s.pullup.passes = []
  if (![1, 2, 3, 4, 5].includes(s.pullup.stage)) s.pullup.stage = 1
  if (!Array.isArray(s.pushup.passes)) s.pushup.passes = []
  if (typeof s.pushup.level !== 'number' || s.pushup.level < 0 || s.pushup.level > 4) s.pushup.level = 1
  if (typeof s.settings.step !== 'number' || s.settings.step <= 0) s.settings.step = 2.5
  if (s.activeId && !s.sessions.some((x) => x.id === s.activeId && x.status === 'active')) s.activeId = undefined
  return s
}

export function loadState(storage: Storage | undefined = safeStorage()): AppState {
  if (!storage) return defaultState()
  let text: string | null = null
  try {
    text = storage.getItem(STORAGE_KEY)
  } catch {
    return defaultState()
  }
  if (!text) return defaultState()
  try {
    return normalize(JSON.parse(text))
  } catch {
    // Keep the broken copy so nothing is lost, then start clean.
    try {
      storage.setItem(`${STORAGE_KEY}.broken.${Date.now()}`, text)
    } catch {
      /* storage full: nothing more we can do */
    }
    return defaultState()
  }
}

export function saveState(state: AppState, storage: Storage | undefined = safeStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function legacyDataPresent(storage: Storage | undefined = safeStorage()): string[] {
  if (!storage) return []
  try {
    return LEGACY_KEYS.filter((k) => storage.getItem(k) !== null)
  } catch {
    return []
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : undefined
  } catch {
    return undefined
  }
}

export function exportJSON(state: AppState): string {
  return JSON.stringify({ app: 'Comeback', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2)
}

export function importJSON(text: string): AppState {
  const parsed = JSON.parse(text) as unknown
  const data = isObj(parsed) && 'data' in parsed ? (parsed as { data: unknown }).data : parsed
  if (!isObj(data) || !('sessions' in data || 'food' in data || 'checkins' in data))
    throw new Error('This file does not look like a Comeback backup.')
  return normalize(data)
}
