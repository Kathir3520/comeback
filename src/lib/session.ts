import { EXERCISES, PUSHUP_LEVELS } from '../data/exercises'
import { NO_BAR_ALTERNATIVE } from '../data/pullup'
import type { ISODate, WorkoutId, WorkoutItem } from '../data/types'
import { COOLDOWN, POSTURE, WARMUP, WORKOUTS, isPullupBlock, phase3Indexes } from '../data/workouts'
import { trainingPhase } from './plan'
import { lastPerformance, personalBests, suggestNext } from './progression'
import { evaluateStage, pushupPassed, recordPullupPass, recordPushupPass, stageInfo } from './pullupRules'
import type { AppState, ItemKind, LoggedSet, Session, SessionItem, SessionWorkout } from './state'

export interface StartOptions {
  date: ISODate
  plannedDate?: ISODate
  workoutId: SessionWorkout
  easy?: boolean
  extraSet?: boolean
  afterExams?: boolean
  noBar?: boolean
}

let counter = 0
export function newId(): string {
  counter = (counter + 1) % 1000
  return `${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function makeItem(kind: ItemKind, w: WorkoutItem, i: number, overrides: Partial<SessionItem> = {}): SessionItem {
  const ex = EXERCISES[w.ex]
  const sets = overrides.sets ?? w.sets
  return {
    key: `${kind}-${i}-${w.ex}`,
    kind,
    exerciseId: w.ex,
    originalId: w.ex,
    swapId: w.swap,
    sets,
    min: w.min,
    max: w.max,
    unit: w.unit,
    rest: w.rest,
    target: w.target ?? ex?.target ?? '',
    perSide: w.perSide,
    note: w.note,
    pushupPath: w.pushupPath,
    log: Array.from({ length: sets }, () => null),
    ...overrides,
  }
}

/** Swap for a push-up path item: one level easier, never below the wall. */
export function pushupSwapFor(level: number): string {
  return PUSHUP_LEVELS[Math.max(0, level - 1)]
}

export function buildSession(state: AppState, o: StartOptions): Session {
  const phase = trainingPhase(o.date).phase
  const items: SessionItem[] = []

  if (o.workoutId === 'POSTURE') {
    POSTURE.forEach((w, i) => items.push(makeItem('posture', w, i)))
  } else {
    const workout = WORKOUTS[o.workoutId as WorkoutId]
    const extra = o.extraSet ? phase3Indexes(workout.id, (id) => EXERCISES[id]?.log === 'weight') : []

    WARMUP.forEach((w, i) => items.push(makeItem('warmup', w, i)))
    const firstEx = workout.steps.find((s) => !isPullupBlock(s)) as WorkoutItem | undefined
    if (firstEx)
      items.push(
        makeItem('warmup', { ...firstEx, sets: 1, rest: 0 }, 99, {
          note: 'One light warm-up set. About half your working weight.',
          swapId: undefined,
        }),
      )

    workout.steps.forEach((step, i) => {
      if (isPullupBlock(step)) {
        if (o.noBar) {
          items.push(makeItem('pullup', { ...NO_BAR_ALTERNATIVE.item, swap: NO_BAR_ALTERNATIVE.swap, target: 'pull-up strength' }, i))
          return
        }
        stageInfo(state.pullup.stage).items.forEach((p, j) =>
          items.push(
            makeItem('pullup', { ...p, target: 'pull-up practice', swap: 'slow-lat-pulldown' }, i * 10 + j, {
              note: p.ex === 'pullup-attempt' ? 'Rest 2 min between attempts.' : undefined,
            }),
          ),
        )
        return
      }
      let w: WorkoutItem = step
      if (step.pushupPath) w = { ...step, ex: PUSHUP_LEVELS[state.pushup.level], swap: pushupSwapFor(state.pushup.level) }
      let sets = w.sets
      if (extra.includes(i)) sets += 1
      if (o.easy) sets = Math.max(1, sets - 1)
      items.push(makeItem('exercise', w, i, { sets }))
    })

    COOLDOWN.forEach((w, i) => items.push(makeItem('cooldown', w, i)))
  }

  const session: Session = {
    id: newId(),
    date: o.date,
    plannedDate: o.plannedDate ?? o.date,
    workoutId: o.workoutId,
    easy: !!o.easy,
    extraSet: !!o.extraSet,
    afterExams: !!o.afterExams,
    noBar: !!o.noBar,
    phase,
    startedAt: Date.now(),
    status: 'active',
    index: 0,
    items,
    pullupStage: state.pullup.stage,
  }
  for (const it of session.items) applyHint(state, session, it)
  return session
}

/** Store the weight suggestion for an item. */
export function applyHint(state: AppState, session: Session, it: SessionItem): void {
  if (it.kind === 'warmup' || it.kind === 'cooldown') {
    it.hint = undefined
    it.hintWeight = undefined
    return
  }
  const s = suggestNext({
    exerciseId: it.exerciseId,
    min: it.min,
    max: it.max,
    sets: it.sets,
    last: lastPerformance(state.sessions, it.exerciseId, session.id),
    step: state.settings.step,
    date: session.date,
    memoryWeight: state.memory[it.exerciseId],
    afterExams: session.afterExams,
    easy: session.easy,
  })
  it.hint = s.text
  it.hintWeight = s.weight
}

export function swapItem(state: AppState, session: Session, index: number): void {
  const it = session.items[index]
  if (!it?.swapId) return
  const prev = it.exerciseId
  it.exerciseId = it.exerciseId === it.swapId ? it.originalId : it.swapId
  if (prev !== it.exerciseId) {
    it.log = Array.from({ length: it.sets }, (_, i) => it.log[i] ?? null).map(() => null)
    it.rating = undefined
  }
  applyHint(state, session, it)
}

export function logSet(state: AppState, session: Session, index: number, setIndex: number, set: LoggedSet): void {
  const it = session.items[index]
  if (!it) return
  while (it.log.length <= setIndex) it.log.push(null)
  it.log[setIndex] = set
  if (typeof set.weight === 'number' && it.kind !== 'warmup') state.memory[it.exerciseId] = set.weight
  if (it.rest > 0) session.rest = { endsAt: Date.now() + it.rest * 1000, total: it.rest }
  session.timer = undefined
}

export function setsDone(session: Session): number {
  return session.items.reduce((n, it) => n + it.log.filter(Boolean).length, 0)
}

/** Finish a session: summary, personal bests, pull-up and push-up passes. */
export function finishSession(state: AppState, session: Session, early: boolean): void {
  session.status = early ? 'ended' : 'done'
  session.endedAt = Date.now()
  session.rest = undefined
  session.timer = undefined
  const prs = personalBests(session, state.sessions)
  const summary = {
    minutes: Math.round((session.endedAt - session.startedAt) / 60000),
    setsDone: setsDone(session),
    prs,
  } as Session['summary'] & object

  const pullItems = session.items.filter((i) => i.kind === 'pullup')
  if (pullItems.length && !session.noBar && session.pullupStage === state.pullup.stage) {
    const r = evaluateStage(state.pullup.stage, pullItems)
    if (r.chinUp && !state.pullup.chinUp) {
      state.pullup.chinUp = session.date
      summary.pullupMessage = 'First chin-up! That is your first milestone.'
    }
    if (r.passed) {
      const stage = state.pullup.stage
      const res = recordPullupPass(state.pullup, session.date, session.id)
      state.pullup = res.state
      if (res.firstPullup) summary.pullupMessage = 'Your first full pull-up. You did it.'
      else if (res.advanced) summary.pullupMessage = `Stage ${stage} passed twice. You moved up to Stage ${res.state.stage}.`
      else if (stage < 5) summary.pullupMessage = `Stage ${stage} passed today (1 of 2 sessions).`
    } else if (!summary.pullupMessage) {
      summary.pullupMessage = `Stage ${state.pullup.stage} practice done. Keep going, it builds every session.`
    }
  }

  for (const it of session.items) {
    if (!it.pushupPath || it.kind !== 'exercise') continue
    const level = PUSHUP_LEVELS.indexOf(it.exerciseId as (typeof PUSHUP_LEVELS)[number])
    const sets = it.log.filter((l): l is LoggedSet => !!l)
    if (level === state.pushup.level && pushupPassed(sets)) {
      const res = recordPushupPass(state.pushup, level, session.date, session.id)
      state.pushup = res.state
      summary.pushupMessage = res.advanced ? 'Push-up level passed twice. Next time you move down a level.' : 'Push-up level passed today (1 of 2 sessions).'
    }
  }
  session.summary = summary
  if (state.activeId === session.id) state.activeId = undefined
}
