import { EXERCISES } from '../data/exercises'
import type { ISODate, Rating } from '../data/types'
import { trainingPhase } from './plan'
import type { LoggedSet, Session, SessionItem } from './state'

export interface LastPerformance {
  date: ISODate
  sets: LoggedSet[]
  planned: number
  min: number
  max: number
  rating?: Rating
}

export interface Suggestion {
  kind: 'start' | 'increase' | 'decrease' | 'hold' | 'afterExams' | 'easy'
  weight?: number
  text: string
}

/** Round to the nearest available weight that is lower than w, about 10% less. */
export function tenPercentLess(w: number, step: number): number {
  if (w <= 0) return 0
  let r = Math.round((w * 0.9) / step) * step
  if (r >= w) r = w - step
  return Math.max(0, round2(r))
}

export function smallestIncrease(w: number, step: number): number {
  return round2(w + step)
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function fmtKg(w: number): string {
  return `${Number.isInteger(w) ? w : w.toFixed(w * 10 === Math.round(w * 10) ? 1 : 2)} kg`
}

/** Find the most recent completed performance of an exercise before a session. */
export function lastPerformance(sessions: Session[], exerciseId: string, beforeSessionId?: string): LastPerformance | undefined {
  const sorted = [...sessions].sort((a, b) => b.startedAt - a.startedAt)
  for (const s of sorted) {
    if (s.id === beforeSessionId) continue
    for (const it of s.items) {
      if (it.exerciseId !== exerciseId || it.kind === 'warmup' || it.kind === 'cooldown') continue
      const sets = it.log.filter((x): x is LoggedSet => !!x)
      if (sets.length === 0) continue
      return { date: s.date, sets, planned: it.sets, min: it.min, max: it.max, rating: it.rating }
    }
  }
  return undefined
}

export function topWeight(sets: LoggedSet[]): number | undefined {
  const ws = sets.map((s) => s.weight).filter((w): w is number => typeof w === 'number')
  return ws.length ? Math.max(...ws) : undefined
}

interface SuggestArgs {
  exerciseId: string
  min: number
  max: number
  sets: number
  last?: LastPerformance
  step: number
  date: ISODate
  memoryWeight?: number
  afterExams?: boolean
  easy?: boolean
}

/** The core progression rule for the next session of one exercise. */
export function suggestNext(a: SuggestArgs): Suggestion {
  const ex = EXERCISES[a.exerciseId]
  const phase = trainingPhase(a.date)
  const rir = phase.rir
  const isWeighted = ex?.log === 'weight'
  const isTime = ex?.log === 'time'
  const last = a.last
  const lastW = last ? topWeight(last.sets) : undefined

  let s = baseSuggestion()

  // Modifiers that ask for a lighter day.
  if (isWeighted && (a.afterExams || a.easy)) {
    const from = s.weight ?? lastW ?? a.memoryWeight
    if (from && from > 0) {
      const w = tenPercentLess(from, a.step)
      s = a.easy
        ? { kind: 'easy', weight: w, text: `Easy version: use about ${fmtKg(w)} (about 10% less) and 1 fewer set.` }
        : { kind: 'afterExams', weight: w, text: `First session after CAT 1: use about ${fmtKg(w)}, about 10% less than before.` }
    }
  }
  return s

  function baseSuggestion(): Suggestion {
    const unit = isTime ? 'seconds' : 'reps'
    // Special rule for the flat dumbbell press.
    if (a.exerciseId === 'flat-db-press') {
      if (phase.phase === 1) {
        if (!last || lastW === undefined)
          return { kind: 'start', weight: a.memoryWeight ?? 7.5, text: 'Use 7.5-10 kg per hand. Leave about 4 reps in the tank.' }
      } else if (lastW === undefined || lastW < 12.5) {
        return { kind: 'increase', weight: 12.5, text: 'Build phase: use about 12.5 kg per hand.' }
      }
    }

    if (!last) {
      if (isWeighted) {
        const note = ex?.bodyweightOk ? ' Bodyweight (0 kg) is fine to start.' : ''
        return {
          kind: 'start',
          weight: a.memoryWeight,
          text: `Choose a weight you could lift for ${a.max} reps with about ${rir} reps left. The app will remember it.${note}`,
        }
      }
      return { kind: 'start', text: `Aim for ${a.min === a.max ? a.min : `${a.min}-${a.max}`} ${unit} with good form.` }
    }

    const values = last.sets.map((x) => (isTime ? x.seconds ?? 0 : x.reps ?? 0))
    const missedMin = values.some((v) => v < last.min) || last.sets.length < last.planned
    const tooHard = last.rating === 'hard'
    const allTop = last.sets.length >= last.planned && values.every((v) => v >= last.max)
    const felt = last.rating === 'easy' || last.rating === 'good'

    if (tooHard || missedMin) {
      if (isWeighted && lastW && lastW > 0) {
        const w = tenPercentLess(lastW, a.step)
        return {
          kind: 'decrease',
          weight: w,
          text: `${tooHard ? 'Too hard last time.' : 'Last time you missed the lowest rep target.'} Try ${fmtKg(w)} (about 10% less), or keep ${fmtKg(lastW)} and do 1 fewer set.`,
        }
      }
      return { kind: 'decrease', text: `${tooHard ? 'Too hard last time.' : 'Last time was short of the target.'} Do 1 fewer set today, or an easier version.` }
    }

    // Flat press: 12.5 kg -> 15 kg once every set at 12.5 felt Easy or Good.
    if (a.exerciseId === 'flat-db-press' && lastW === 12.5 && phase.phase >= 2) {
      if (felt && last.sets.every((x) => (x.reps ?? 0) >= last.min))
        return { kind: 'increase', weight: 15, text: '12.5 kg felt Easy or Good for every set. Move up to 15 kg.' }
      return { kind: 'hold', weight: 12.5, text: 'Stay at 12.5 kg until every set feels Easy or Good.' }
    }

    if (allTop && felt) {
      if (isWeighted && lastW !== undefined) {
        const w = smallestIncrease(lastW, a.step)
        return { kind: 'increase', weight: w, text: `Every set reached ${last.max} reps. Try ${fmtKg(w)}, the smallest jump.` }
      }
      if (isTime) return { kind: 'increase', text: 'You reached the top of the range. Add about 5 seconds.' }
      return { kind: 'increase', text: 'You reached the top of the range. Try 1 more rep per set.' }
    }

    if (isWeighted && lastW !== undefined)
      return { kind: 'hold', weight: lastW, text: `Stay at ${fmtKg(lastW)}. One more rep than last time.` }
    return { kind: 'hold', text: 'One more rep than last time.' }
  }
}

/** Short text of what was lifted last time, e.g. "12.5 kg x 10, 10, 9". */
export function describeLast(last: LastPerformance | undefined, exerciseId: string): string | null {
  if (!last) return null
  const ex = EXERCISES[exerciseId]
  const sets = last.sets
  if (ex?.log === 'time') return sets.map((s) => `${s.seconds ?? 0}s`).join(', ')
  if (ex?.log === 'attempt') return sets.map((s) => (s.result === 'pull' ? 'pull-up' : s.result === 'chin' ? 'chin-up' : 'not yet')).join(', ')
  const reps = sets.map((s) => s.reps ?? 0).join(', ')
  const w = topWeight(sets)
  if (ex?.log === 'weight' && w !== undefined) return `${w > 0 ? fmtKg(w) : 'Bodyweight'} x ${reps}`
  if (ex?.log === 'reps-lower') return `${reps} reps, shortest lowering ${Math.min(...sets.map((s) => s.lowerSec ?? 0))}s`
  return `${reps} reps`
}

/** Which items in a session set a new personal best. */
export function personalBests(session: Session, history: Session[]): string[] {
  const out: string[] = []
  const others = history.filter((s) => s.id !== session.id && s.startedAt < session.startedAt)
  for (const it of session.items) {
    if (it.kind === 'warmup' || it.kind === 'cooldown') continue
    const sets = it.log.filter((x): x is LoggedSet => !!x)
    if (!sets.length) continue
    const ex = EXERCISES[it.exerciseId]
    const prev = others.flatMap((s) => s.items.filter((x) => x.exerciseId === it.exerciseId && x.kind !== 'warmup' && x.kind !== 'cooldown').flatMap((x) => x.log.filter((l): l is LoggedSet => !!l)))
    if (!prev.length) continue
    if (ex?.log === 'weight') {
      const best = bestLift(sets)
      const prevBest = bestLift(prev)
      if (best && prevBest && (best.weight > prevBest.weight || (best.weight === prevBest.weight && best.reps > prevBest.reps)))
        out.push(`${ex.name}: ${best.weight > 0 ? fmtKg(best.weight) : 'bodyweight'} x ${best.reps}`)
    } else if (ex?.log === 'time') {
      const b = Math.max(...sets.map((s) => s.seconds ?? 0))
      const p = Math.max(...prev.map((s) => s.seconds ?? 0))
      if (b > p) out.push(`${ex.name}: ${b} sec`)
    } else if (ex) {
      const b = Math.max(...sets.map((s) => s.reps ?? 0))
      const p = Math.max(...prev.map((s) => s.reps ?? 0))
      if (b > p) out.push(`${ex.name}: ${b} reps`)
    }
  }
  return out
}

export function bestLift(sets: LoggedSet[]): { weight: number; reps: number } | undefined {
  let best: { weight: number; reps: number } | undefined
  for (const s of sets) {
    if (typeof s.weight !== 'number' || !s.reps) continue
    if (!best || s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps)) best = { weight: s.weight, reps: s.reps }
  }
  return best
}

export function itemIsWeighted(it: Pick<SessionItem, 'exerciseId'>): boolean {
  return EXERCISES[it.exerciseId]?.log === 'weight'
}
