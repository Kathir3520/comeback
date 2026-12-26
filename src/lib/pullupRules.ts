import { PASSES_NEEDED, PULLUP_STAGES } from '../data/pullup'
import { PUSHUP_LEVELS } from '../data/exercises'
import type { ISODate } from '../data/types'
import type { LoggedSet, PullupState, PushupState, SessionItem } from './state'

type ItemLog = Pick<SessionItem, 'exerciseId' | 'log'>

const setsOf = (items: ItemLog[], ex: string): LoggedSet[] =>
  items.filter((i) => i.exerciseId === ex).flatMap((i) => i.log.filter((l): l is LoggedSet => !!l))

const lightOrLess = (h?: string) => h === 'light' || h === 'little' || h === 'none'
const littleOrNone = (h?: string) => h === 'little' || h === 'none'

export interface StageResult {
  passed: boolean
  chinUp: boolean
  checks: { text: string; ok: boolean }[]
}

/** Did today's logged practice meet the pass test for this stage? */
export function evaluateStage(stage: number, items: ItemLog[]): StageResult {
  const checks: { text: string; ok: boolean }[] = []
  let chinUp = false
  switch (stage) {
    case 1: {
      const hang = Math.max(0, ...setsOf(items, 'dead-hang').map((s) => s.seconds ?? 0))
      const pulls = setsOf(items, 'scap-pull').filter((s) => (s.reps ?? 0) >= 8).length
      checks.push({ text: `One 30-sec hang (best today: ${hang} sec)`, ok: hang >= 30 })
      checks.push({ text: `2 sets of 8 shoulder-blade pulls (${Math.min(pulls, 2)} of 2)`, ok: pulls >= 2 })
      break
    }
    case 2: {
      const good = setsOf(items, 'foot-pullup').filter((s) => (s.reps ?? 0) >= 8 && lightOrLess(s.help)).length
      checks.push({ text: `3 sets of 8 with light help (${Math.min(good, 3)} of 3)`, ok: good >= 3 })
      break
    }
    case 3: {
      const good = setsOf(items, 'slow-lowering').filter((s) => (s.reps ?? 0) >= 3 && (s.lowerSec ?? 0) >= 8).length
      checks.push({ text: `3 sets of 3, every lowering 8 sec (${Math.min(good, 3)} of 3)`, ok: good >= 3 })
      break
    }
    case 4: {
      const hold = Math.max(0, ...setsOf(items, 'top-hold').map((s) => s.seconds ?? 0))
      const good = setsOf(items, 'light-help-pullup').filter((s) => (s.reps ?? 0) >= 5 && littleOrNone(s.help)).length
      checks.push({ text: `One 15-sec top hold (best today: ${hold} sec)`, ok: hold >= 15 })
      checks.push({ text: `3 sets of 5 with very little help (${Math.min(good, 3)} of 3)`, ok: good >= 3 })
      break
    }
    case 5: {
      const attempts = setsOf(items, 'pullup-attempt')
      chinUp = attempts.some((s) => s.result === 'chin' || s.result === 'pull')
      const pull = attempts.some((s) => s.result === 'pull')
      checks.push({ text: '1 full clean pull-up, straight arms to chin over the bar', ok: pull })
      break
    }
  }
  return { passed: checks.length > 0 && checks.every((c) => c.ok), chinUp, checks }
}

/** Number of separate sessions in which the current stage was passed. */
export function passCount(state: PullupState, stage = state.stage): number {
  return new Set(state.passes.filter((p) => p.stage === stage).map((p) => p.sessionId)).size
}

/**
 * Record a pass. Moving on needs passes in 2 separate sessions.
 * Stage 5 is the goal: one pass is the first pull-up.
 */
export function recordPullupPass(state: PullupState, date: ISODate, sessionId: string): { state: PullupState; advanced: boolean; firstPullup: boolean } {
  const next: PullupState = { ...state, passes: [...state.passes] }
  if (!next.passes.some((p) => p.stage === state.stage && p.sessionId === sessionId))
    next.passes.push({ stage: state.stage, date, sessionId })
  if (state.stage === 5) {
    const first = !next.pullUp
    if (first) next.pullUp = date
    return { state: next, advanced: false, firstPullup: first }
  }
  if (passCount(next, state.stage) >= PASSES_NEEDED) {
    next.stage = (state.stage + 1) as PullupState['stage']
    return { state: next, advanced: true, firstPullup: false }
  }
  return { state: next, advanced: false, firstPullup: false }
}

export function stageInfo(stage: number) {
  return PULLUP_STAGES[Math.min(Math.max(stage, 1), 5) - 1]
}

/** Push-up path: 2 x 10 clean reps at the current level, in 2 sessions. */
export function pushupPassed(sets: LoggedSet[]): boolean {
  return sets.filter((s) => (s.reps ?? 0) >= 10).length >= 2
}

export function recordPushupPass(state: PushupState, level: number, date: ISODate, sessionId: string): { state: PushupState; advanced: boolean } {
  const next: PushupState = { ...state, passes: [...state.passes] }
  if (level !== state.level) return { state: next, advanced: false }
  if (!next.passes.some((p) => p.level === level && p.sessionId === sessionId)) next.passes.push({ level, date, sessionId })
  const count = new Set(next.passes.filter((p) => p.level === level).map((p) => p.sessionId)).size
  if (count >= PASSES_NEEDED && level < PUSHUP_LEVELS.length - 1) {
    next.level = level + 1
    return { state: next, advanced: true }
  }
  return { state: next, advanced: false }
}
