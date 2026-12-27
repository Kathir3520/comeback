import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ISODate } from './data/types'
import { todayISO } from './lib/date'
import { getDay, type DayPlan } from './lib/plan'
import { emptyFoodDay, type AppState, type FoodDay, type Session } from './lib/state'
import { loadState, saveState } from './lib/storage'
import { buildDemoState, demoMode } from './lib/demo'

const DEMO = typeof window !== 'undefined' ? demoMode() : null

interface Store {
  state: AppState
  /** Change state with a recipe that edits a copy. Saved straight away. */
  update: (recipe: (draft: AppState) => void) => void
  replace: (next: AppState) => void
  today: ISODate
  day: (date: ISODate) => DayPlan
  saveError: boolean
  active?: Session
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => (DEMO !== null ? buildDemoState(todayISO(), DEMO) : loadState()))
  const [saveError, setSaveError] = useState(false)
  const [today, setToday] = useState(todayISO())
  const stateRef = useRef(state)
  stateRef.current = state

  const commit = useCallback((next: AppState) => {
    stateRef.current = next
    setState(next)
    if (DEMO === null) setSaveError(!saveState(next))
  }, [])

  const update = useCallback(
    (recipe: (draft: AppState) => void) => {
      const draft = structuredClone(stateRef.current)
      recipe(draft)
      commit(draft)
    },
    [commit],
  )

  // Keep "today" correct after midnight.
  useEffect(() => {
    const t = setInterval(() => setToday(todayISO()), 30000)
    const vis = () => setToday(todayISO())
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  // Another tab changed the data.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'comeback.v1' && DEMO === null) {
        const next = loadState()
        stateRef.current = next
        setState(next)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<Store>(
    () => ({
      state,
      update,
      replace: commit,
      today,
      day: (date) => getDay(date, state.schedule),
      saveError,
      active: state.sessions.find((s) => s.id === state.activeId && s.status === 'active'),
    }),
    [state, update, commit, today, saveError],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}

export function foodDayOf(state: AppState, date: ISODate): FoodDay {
  return { ...emptyFoodDay(), ...(state.food[date] ?? {}) }
}

export function ensureFoodDay(draft: AppState, date: ISODate): FoodDay {
  draft.food[date] = { ...emptyFoodDay(), ...(draft.food[date] ?? {}) }
  return draft.food[date]
}
