import type { DayKind, ISODate, PhaseInfo, WorkoutId } from '../data/types'
import {
  CAT1_DATES, CAT1_END, CLASS_DAYS, DAY_NOTES, HOLIDAYS, MARCH_END, MARCH_PATTERN, MARCH_START, PHASES,
  PLAN_END, PLAN_START, SESSIONS, STUDY_HOLIDAYS, TERM_START, VIBRANCE,
} from '../data/schedule'
import { WORKOUTS } from '../data/workouts'
import { addDays, weekStart, weekday } from './date'
import type { AppState, ScheduleEdits, Session } from './state'

export interface DayPlan {
  date: ISODate
  kind: DayKind
  /** Text label for the day type, e.g. "Gym", "CAT 1". */
  label: string
  /** Short calendar label. */
  short: string
  workout?: WorkoutId
  holiday: boolean
  note?: string
  provisional: boolean
  movedFrom?: ISODate
  movedTo?: ISODate
  missed: boolean
  /** A workout that was planned here but is not happening. */
  cancelled?: { workout: WorkoutId; reason: 'cat2' | 'fat' | 'nogym' | 'moved' }
  userAdded?: 'cat2' | 'fat' | 'holiday'
  phase: PhaseInfo | null
}

const EMPTY_EDITS: ScheduleEdits = { moves: {}, missed: [], noGym: [], added: {}, short: [], marchConfirmed: false }

export function phaseFor(date: ISODate): PhaseInfo | null {
  if (date < PLAN_START || date > PLAN_END) return null
  return PHASES.find((p) => date >= p.start && date <= p.end) ?? null
}

/** The phase whose rules apply: before the plan starts, use Phase 1. */
export function trainingPhase(date: ISODate): PhaseInfo {
  return phaseFor(date) ?? (date < PLAN_START ? PHASES[0] : PHASES[PHASES.length - 1])
}

interface BaseDay {
  kind: DayKind
  workout?: WorkoutId
  holiday: boolean
  provisional: boolean
  note?: string
}

/** The plan exactly as written, with no edits. */
export function baseDay(date: ISODate): BaseDay {
  if (date < PLAN_START) return { kind: 'before', holiday: false, provisional: false }
  if (date > PLAN_END) return { kind: 'finished', holiday: false, provisional: false }
  const holiday = HOLIDAYS.includes(date)
  const note = DAY_NOTES[date]
  if (CAT1_DATES.includes(date)) return { kind: 'cat1', holiday: false, provisional: false }
  if (STUDY_HOLIDAYS.includes(date)) return { kind: 'study', holiday: true, provisional: false }
  if (CLASS_DAYS.includes(date)) return { kind: 'class', holiday: false, provisional: false }
  if (VIBRANCE.includes(date)) return { kind: 'vibrance', holiday: false, provisional: false }
  let workout: WorkoutId | undefined = SESSIONS[date]
  let provisional = false
  if (!workout && date >= MARCH_START && date <= MARCH_END) {
    workout = MARCH_PATTERN[weekday(date)]
    provisional = !!workout
  }
  if (workout) return { kind: 'gym', workout, holiday, provisional, note }
  return { kind: holiday ? 'holiday' : 'rest', holiday, provisional: false, note }
}

const LABELS: Record<DayKind, [string, string]> = {
  gym: ['Gym', 'Gym'],
  rest: ['Rest', 'Rest'],
  cat1: ['CAT 1', 'CAT 1'],
  cat2: ['CAT 2', 'CAT 2'],
  fat: ['FAT', 'FAT'],
  study: ['Holiday, study only', 'Study'],
  holiday: ['Holiday', 'Holiday'],
  class: ['Class day, no gym', 'Class'],
  vibrance: ['Vibrance, no gym', 'Vibrance'],
  nogym: ['No gym', 'No gym'],
  before: ['Before the plan', ''],
  finished: ['Plan finished', ''],
}

export function getDay(date: ISODate, edits: ScheduleEdits = EMPTY_EDITS): DayPlan {
  const base = baseDay(date)
  let kind = base.kind
  let workout = base.workout
  let provisional = base.provisional && !edits.marchConfirmed
  let holiday = base.holiday
  let cancelled: DayPlan['cancelled']
  let movedFrom: ISODate | undefined
  let movedTo: ISODate | undefined
  const added = base.kind === 'before' || base.kind === 'finished' ? undefined : edits.added[date]

  // A session moved away from this day.
  if (workout && edits.moves[date]) {
    movedTo = edits.moves[date]
    cancelled = { workout, reason: 'moved' }
    workout = undefined
    kind = holiday ? 'holiday' : 'rest'
  }
  // A session moved to this day.
  for (const [from, to] of Object.entries(edits.moves)) {
    if (to === date) {
      const b = baseDay(from)
      if (b.workout) {
        workout = b.workout
        movedFrom = from
        provisional = b.provisional && !edits.marchConfirmed
        if (kind !== 'gym' && !['cat1', 'study', 'class'].includes(kind)) kind = 'gym'
      }
    }
  }

  if (added === 'cat2' || added === 'fat') {
    if (workout) cancelled = { workout, reason: added }
    workout = undefined
    kind = added
  } else if (added === 'holiday') {
    holiday = true
    if (kind === 'rest') kind = 'holiday'
  }

  // Never a workout on a CAT or FAT day.
  if (kind === 'cat1' || kind === 'cat2' || kind === 'fat') workout = undefined

  if (workout && edits.noGym.includes(date)) {
    cancelled = { workout, reason: 'nogym' }
    workout = undefined
    kind = 'nogym'
  }

  if (workout && edits.short.includes(date)) workout = 'SHORT'
  if (workout) kind = 'gym'

  const [label, short] = LABELS[kind]
  return {
    date,
    kind,
    label,
    short: kind === 'gym' && workout ? workout === 'SHORT' ? 'Short' : workout : short,
    workout,
    holiday,
    note: base.note,
    provisional: !!workout && provisional,
    movedFrom,
    movedTo,
    missed: !!workout && edits.missed.includes(date),
    cancelled,
    userAdded: added,
    phase: phaseFor(date),
  }
}

export function workoutTitle(id: WorkoutId): string {
  return id === 'SHORT' ? `SHORT · ${WORKOUTS.SHORT.name}` : `${id} · ${WORKOUTS[id].name}`
}

const BLOCKED_FOR_GYM: DayKind[] = ['cat1', 'cat2', 'fat', 'study', 'class', 'before', 'finished']

/** Why a workout cannot be moved to this date, or null if it can. */
export function moveBlockReason(to: ISODate, edits: ScheduleEdits): string | null {
  const d = getDay(to, edits)
  if (d.kind === 'cat1' || d.kind === 'cat2' || d.kind === 'fat') return 'No workouts on CAT or FAT days.'
  if (BLOCKED_FOR_GYM.includes(d.kind)) return `${d.label}: no gym on this day.`
  if (d.workout) return 'There is already a workout on this day.'
  const wd = weekday(to)
  if (to >= TERM_START && (wd === 2 || wd === 4) && !d.holiday) return 'No gym on Tuesdays or Thursdays during term.'
  return null
}

export function canAddExamDay(date: ISODate): boolean {
  return date >= PLAN_START && date <= PLAN_END
}

/** All gym days (after edits) in a date range, inclusive. */
export function plannedDays(from: ISODate, to: ISODate, edits: ScheduleEdits): DayPlan[] {
  const out: DayPlan[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const p = getDay(d, edits)
    if (p.workout) out.push(p)
  }
  return out
}

export function isWorkoutSession(s: Session): boolean {
  return s.workoutId !== 'POSTURE'
}

export function completedFor(plannedDate: ISODate, sessions: Session[]): Session | undefined {
  return sessions.find((s) => s.plannedDate === plannedDate && s.status !== 'active' && isWorkoutSession(s))
}

/**
 * Phase 3 is offered only if every session planned last week was completed
 * and most exercises were rated Easy or Good.
 */
export function phase3Eligible(date: ISODate, state: Pick<AppState, 'sessions' | 'schedule'>): { ok: boolean; reason: string } {
  const p = phaseFor(date)
  if (!p || p.phase !== 3) return { ok: false, reason: 'Not in the Stronger phase yet.' }
  const start = addDays(weekStart(date), -7)
  const end = addDays(start, 6)
  const planned = plannedDays(start, end, state.schedule)
  if (planned.length === 0) return { ok: false, reason: 'No sessions were planned last week, so stay on the Build sets.' }
  const done = planned.map((d) => completedFor(d.date, state.sessions))
  if (done.some((s) => !s)) return { ok: false, reason: 'Last week had a missed session, so stay on the Build sets this week.' }
  let goodOrEasy = 0
  let rated = 0
  for (const s of done) {
    for (const it of s!.items) {
      if (it.kind !== 'exercise' || !it.rating) continue
      rated++
      if (it.rating !== 'hard') goodOrEasy++
    }
  }
  if (rated === 0 || goodOrEasy / rated <= 0.5)
    return { ok: false, reason: 'Most exercises last week felt too hard, so stay on the Build sets.' }
  return { ok: true, reason: 'You completed last week and most exercises felt Easy or Good.' }
}

/** First session of this workout after CAT 1 ends: suggest about 10% less weight. */
export function isFirstAfterExams(date: ISODate, workout: WorkoutId, sessions: Session[]): boolean {
  if (date <= CAT1_END) return false
  return !sessions.some((s) => s.workoutId === workout && s.date > CAT1_END && s.date < date && s.status !== 'active')
}
