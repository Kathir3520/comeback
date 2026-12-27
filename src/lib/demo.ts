// Demo mode: open the app with ?demo in the address to see it filled with sample
// training history. Demo data lives in memory only and is never saved, so it can
// never mix with real data on the device.
import { EXERCISES } from '../data/exercises'
import { PLAN_START } from '../data/schedule'
import type { ISODate } from '../data/types'
import { addDays, diffDays, parseISO } from './date'
import { getDay, isFirstAfterExams } from './plan'
import { lastPerformance, topWeight } from './progression'
import { buildSession, finishSession, logSet } from './session'
import { defaultState, emptyFoodDay, type AppState, type LoggedSet, type Session } from './state'

export function demoMode(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('demo')
  } catch {
    return null
  }
}

const START_KG: Record<string, number> = {
  'flat-db-press': 7.5, 'incline-db-press': 7.5, 'one-arm-row': 10, 'chest-supported-row': 7.5, 'seated-shoulder-press': 5,
  'standing-shoulder-press': 5, 'lateral-raise': 2.5, 'db-curl': 5, 'hammer-curl': 5, 'incline-curl': 5, 'overhead-triceps': 5,
  'lying-triceps': 5, 'goblet-squat': 10, 'db-box-squat': 7.5, rdl: 10, 'lat-pulldown': 25, 'two-db-row': 7.5, 'weighted-glute-bridge': 10,
  'reverse-lunge': 5, 'low-step-up': 5, 'db-pullover': 7.5, 'rear-raise': 2.5, 'wrist-curl': 5, 'reverse-wrist-curl': 2.5, 'calf-raise': 0,
}

const at = (date: ISODate, h: number, m = 0) => {
  const d = parseISO(date)
  d.setHours(h, m, 0, 0)
  return d.getTime()
}

/** Fill one item the way a steady beginner would. */
function fill(state: AppState, s: Session, i: number, n: number) {
  const it = s.items[i]
  const ex = EXERCISES[it.exerciseId]
  const wobble = (n + i) % 3 === 0
  for (let k = 0; k < it.sets; k++) {
    let set: LoggedSet = { doneAt: 0 }
    switch (ex?.log) {
      case 'weight': {
        // A steady beginner curve: one small jump about every 4 sessions of an exercise.
        const seen = state.sessions.filter((x) => x.id !== s.id && x.items.some((y) => y.exerciseId === it.exerciseId && y.kind === 'exercise')).length
        let w = (START_KG[it.exerciseId] ?? 5) + 2.5 * Math.floor(seen / 4)
        if (it.exerciseId === 'flat-db-press') w = s.date < '2027-01-04' ? 7.5 : seen < 6 ? 12.5 : 15
        if (it.kind === 'warmup') w = Math.max(0, Math.round(w / 2 / 2.5) * 2.5)
        const top = it.kind === 'warmup' || seen % 4 === 3
        set = { weight: w, reps: top ? it.max : Math.max(it.min, it.max - 1 - (wobble && k === it.sets - 1 ? 1 : 0)), doneAt: 0 }
        break
      }
      case 'time':
        set = { seconds: it.exerciseId === 'dead-hang' ? Math.min(34, 12 + n * 2) : it.max, doneAt: 0 }
        break
      case 'reps-help':
        set = { reps: it.max, help: n > 14 ? 'little' : 'light', doneAt: 0 }
        break
      case 'reps-lower':
        set = { reps: it.max, lowerSec: 6, doneAt: 0 }
        break
      case 'attempt':
        set = { reps: 0, result: 'none', doneAt: 0 }
        break
      default:
        set = { reps: it.exerciseId === 'scap-pull' ? Math.min(10, 5 + Math.floor(n / 2)) : it.max, doneAt: 0 }
    }
    logSet(state, s, i, k, set)
  }
  if (it.kind !== 'warmup' && it.kind !== 'cooldown') it.rating = wobble ? 'good' : n % 4 === 0 ? 'easy' : 'good'
}

export function buildDemoState(today: ISODate, mode: string): AppState {
  const state = defaultState()
  state.settings.theme = 'dark'
  let n = 0
  for (let d = PLAN_START; d < today; d = addDays(d, 1)) {
    const day = getDay(d, state.schedule)
    if (!day.workout) continue
    const s = buildSession(state, { date: d, workoutId: day.workout, afterExams: isFirstAfterExams(d, day.workout, state.sessions) })
    state.sessions.push(s)
    state.activeId = s.id
    s.items.forEach((_, i) => fill(state, s, i, n))
    finishSession(state, s, false)
    const minutes = 52 + ((n * 7) % 17)
    s.startedAt = at(d, 16, 5)
    s.endedAt = s.startedAt + minutes * 60000
    if (s.summary) s.summary.minutes = minutes
    n++
  }
  // Body weight a few mornings a week, slowly going up as muscle is added.
  for (let d = PLAN_START, i = 0; d < today; d = addDays(d, 1), i++) {
    if (i % 3 === 1) continue
    state.bodyWeight[d] = Math.round((61 + diffDays(PLAN_START, d) * 0.018 + (((i * 37) % 7) - 3) * 0.08) * 10) / 10
  }
  for (let d = PLAN_START; d < today; d = addDays(d, 14)) {
    const k = diffDays(PLAN_START, d) / 14
    state.checkins.push({ date: d, weight: state.bodyWeight[d] ?? 61 + k * 0.25, pushups: 3 + k * 2, trousers: 'same', arm: 28 + k * 0.3 })
  }
  // Today's food so far.
  const food = emptyFoodDay()
  food.ticks = { eggs: true, oats: true, lunch: true, rice: true }
  food.lunchChicken = true
  food.lunchRice = true
  food.veg = ['Beans', 'Carrot']
  food.creatine = true
  state.food[today] = food
  state.water[today] = 6

  if (mode === 'player') {
    const day = getDay(today, state.schedule)
    if (day.workout) {
      const s = buildSession(state, { date: today, workoutId: day.workout })
      state.sessions.push(s)
      state.activeId = s.id
      const i = s.items.findIndex((x) => x.kind === 'exercise' && EXERCISES[x.exerciseId]?.log === 'weight')
      for (let k = 0; k < i; k++) fill(state, s, k, n)
      s.index = i
      const prev = lastPerformance(state.sessions, s.items[i].exerciseId, s.id)
      const w = (prev && topWeight(prev.sets)) ?? 12.5
      logSet(state, s, i, 0, { weight: w, reps: 10, doneAt: Date.now() - 20000 })
      s.rest = { endsAt: Date.now() + 74000, total: 90 }
      s.startedAt = Date.now() - 23 * 60000
    }
  }
  return state
}
