import { useState } from 'react'
import { ExerciseAnimation } from '../anim/ExerciseAnimation'
import { FoodChecklist, ProteinBar, SupplementsCard, WaterCard } from '../components/FoodParts'
import { Button, Card, Chip, Icon, Label, Note } from '../components/ui'
import { EXERCISES } from '../data/exercises'
import { PLAN_END, GYM_TIME } from '../data/schedule'
import { SAFETY_NOTE } from '../data/pullup'
import type { WorkoutId } from '../data/types'
import { POSTURE, WORKOUTS, isPullupBlock } from '../data/workouts'
import { diffDays, formatLong, formatShort } from '../lib/date'
import { completedFor, isFirstAfterExams, phase3Eligible, trainingPhase, workoutTitle, type DayPlan } from '../lib/plan'
import { go } from '../lib/route'
import { buildSession, finishSession } from '../lib/session'
import { stageInfo } from '../lib/pullupRules'
import { useStore } from '../store'
import { PlanFinished } from './PlanFinished'

const KIND_STYLE: Record<string, string> = {
  gym: 'bg-accent text-on-accent',
  rest: 'bg-surface-2 text-ink',
  cat1: 'bg-ink text-bg',
  cat2: 'bg-ink text-bg',
  fat: 'bg-ink text-bg',
  study: 'bg-sky-600 text-white',
  holiday: 'bg-emerald-600 text-white',
  class: 'bg-surface-2 text-ink',
  vibrance: 'bg-pink-600 text-white',
  nogym: 'bg-surface-2 text-ink',
}

export function DayBadge({ day }: { day: DayPlan }) {
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-xs font-extrabold ${KIND_STYLE[day.kind] ?? 'bg-surface-2'}`}>
      {day.kind === 'gym' ? 'Gym day' : day.label}
      {day.kind === 'gym' && day.holiday ? ' · Holiday' : ''}
    </span>
  )
}

export default function Today() {
  const store = useStore()
  const { state, today, update, active } = store
  const day = store.day(today)
  const phase = trainingPhase(today)
  const lastCheckin = [...state.checkins].sort((a, b) => b.date.localeCompare(a.date))[0]
  const checkinDue = !lastCheckin || diffDays(lastCheckin.date, today) >= 14
  const showCelebration = !!state.pullup.pullUp && !state.pullup.celebrated

  if (day.kind === 'finished') return <PlanFinished />

  const staleActive = active && active.date !== today ? active : undefined

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <Label>{formatLong(today)}</Label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <DayBadge day={day} />
          {day.provisional && <span className="rounded-full px-3 py-1 text-xs font-bold ring-1 ring-line">Provisional</span>}
          {day.note && <span className="rounded-full px-3 py-1 text-xs font-bold ring-1 ring-line">{day.note}</span>}
          {day.kind !== 'before' && (
            <span className="text-xs font-bold text-muted">
              Phase {phase.phase} · {phase.name}
            </span>
          )}
        </div>
        <h1 className="mt-3 text-[28px] leading-tight font-extrabold tracking-tight">{headline(day)}</h1>
      </header>

      {showCelebration && (
        <Card className="bg-accent text-on-accent ring-0">
          <div className="text-xs font-extrabold uppercase tracking-widest">Milestone</div>
          <div className="mt-1 text-3xl font-extrabold">First pull-up</div>
          <p className="mt-1 text-[15px] font-medium">Straight arms to chin over the bar, all by yourself. That took real work. Keep practising for 2, then 3.</p>
          <Button variant="secondary" className="mt-3 bg-on-accent text-accent" onClick={() => update((d) => void (d.pullup.celebrated = true))}>
            Thanks
          </Button>
        </Card>
      )}

      {staleActive && (
        <Card>
          <p className="text-[15px] font-semibold">You have an unfinished workout from {formatShort(staleActive.date)}.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="primary" onClick={() => go('workout')}>
              Open it
            </Button>
            <Button variant="ghost" onClick={() => update((d) => { const s = d.sessions.find((x) => x.id === staleActive.id); if (s) finishSession(d, s, true) })}>
              Save and close
            </Button>
          </div>
        </Card>
      )}

      {day.kind === 'gym' && day.workout && <GymCard day={day} />}
      {(day.kind === 'rest' || day.kind === 'holiday' || day.kind === 'before' || day.kind === 'nogym' || day.kind === 'vibrance' || day.kind === 'class') && <PostureCard />}

      {(day.kind === 'cat1' || day.kind === 'cat2' || day.kind === 'fat') && (
        <Note tone="accent">
          <strong>Study first, no gym today.</strong> Eat well, drink water and take your creatine. Your training will be waiting after the exam.
        </Note>
      )}
      {day.kind === 'study' && <Note>Holiday for studying. No gym today. A short walk between study blocks helps.</Note>}

      {checkinDue && day.kind !== 'before' && (
        <button onClick={() => go('progress')} className="flex w-full items-center justify-between rounded-3xl bg-surface p-4 text-left ring-1 ring-line">
          <span>
            <span className="block text-[15px] font-extrabold">Two-week check-in</span>
            <span className="block text-[13px] text-muted">Weight, push-ups and how your trousers fit. Takes a minute.</span>
          </span>
          <Icon name="chevronRight" />
        </button>
      )}

      <Card title="Today's food" action={<button className="min-h-11 px-2 text-sm font-bold text-accent" onClick={() => go('food')}>Open</button>}>
        <ProteinBar date={today} />
        <div className="mt-2">
          <FoodChecklist date={today} compact />
        </div>
      </Card>

      <SupplementsCard date={today} gymDay={day.kind === 'gym'} />
      <WaterCard date={today} />
      <p className="px-1 pb-2 text-[12px] leading-snug text-muted">{SAFETY_NOTE}</p>
    </div>
  )
}

function headline(day: DayPlan): string {
  switch (day.kind) {
    case 'gym':
      return day.workout ? workoutTitle(day.workout) : 'Gym day'
    case 'cat1':
    case 'cat2':
    case 'fat':
      return 'Study first, no gym today'
    case 'study':
      return 'Study day, no gym'
    case 'class':
      return 'Class day, no gym'
    case 'vibrance':
      return 'Vibrance, no gym planned'
    case 'nogym':
      return 'No gym today'
    case 'holiday':
      return 'Holiday, rest day'
    case 'before':
      return 'Your plan starts on Monday 28 December'
    default:
      return 'Rest day'
  }
}

function GymCard({ day }: { day: DayPlan }) {
  const { state, update, today, active } = useStore()
  const wid = day.workout as WorkoutId
  const done = completedFor(day.movedFrom ?? day.date, state.sessions) ?? state.sessions.find((s) => s.date === today && s.status !== 'active' && s.workoutId !== 'POSTURE')
  const activeToday = active && active.date === today ? active : undefined
  const [easy, setEasy] = useState(false)
  const p3 = phase3Eligible(today, state)
  const [extra, setExtra] = useState(false)
  const workout = WORKOUTS[wid]
  const hasPullups = workout.steps.some(isPullupBlock)
  const afterExams = isFirstAfterExams(today, wid, state.sessions)
  const phase = trainingPhase(today)

  const start = () => {
    update((d) => {
      const s = buildSession(d, {
        date: today,
        plannedDate: day.movedFrom ?? day.date,
        workoutId: wid,
        easy,
        extraSet: p3.ok && extra,
        afterExams,
        noBar: d.pullup.noBar,
      })
      d.sessions.push(s)
      d.activeId = s.id
    })
    go('workout')
  }

  if (done && !activeToday) {
    return (
      <Card>
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-good/15 text-good">
            <Icon name="check" size={26} />
          </span>
          <div>
            <div className="text-lg font-extrabold">Workout done</div>
            <div className="text-sm text-muted">
              {done.summary ? `${done.summary.minutes} min · ${done.summary.setsDone} sets` : 'Saved'}
              {done.status === 'ended' ? ' · finished early' : ''}
            </div>
          </div>
        </div>
        {done.summary?.prs.length ? <p className="mt-3 text-sm font-semibold">New best: {done.summary.prs.join(', ')}</p> : null}
        <p className="mt-3 text-sm text-muted">Rest well tonight. Recovery is where the strength is built.</p>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden p-0">
      <div className="p-4 pb-0">
        <div className="flex items-baseline justify-between">
          <Label>{workout.focus}</Label>
          <span className="text-xs font-bold text-muted">{GYM_TIME}</span>
        </div>
        <div className="mt-1 text-sm text-muted">
          About {workout.minutes} min with warm-up and cool-down · {phase.effort.split('.')[0]}.
        </div>
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
        {workout.steps.map((s, i) => {
          const id = isPullupBlock(s) ? stageInfo(state.pullup.stage).items[0].ex : s.ex
          return (
            <div key={i} className="w-24 shrink-0">
              <div className="aspect-square rounded-2xl bg-surface-2">
                <ExerciseAnimation exerciseId={id} controls={false} forceStatic className="h-full" />
              </div>
              <div className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight">{isPullupBlock(s) ? 'Pull-up practice' : EXERCISES[s.ex].name}</div>
            </div>
          )
        })}
      </div>
      <div className="space-y-3 p-4 pt-1">
        {activeToday ? (
          <Button variant="primary" size="xl" className="w-full" onClick={() => go('workout')}>
            <Icon name="play" /> Continue workout
          </Button>
        ) : (
          <Button variant="primary" size="xl" className="w-full" onClick={start}>
            <Icon name="play" /> Start workout
          </Button>
        )}
        {!activeToday && (
          <>
            {afterExams && <Note tone="accent">First {wid} session after CAT 1: the app will suggest about 10% less weight today.</Note>}
            {p3.ok && wid !== 'SHORT' && (
              <Note tone="good">
                <strong>Ready for Stronger sets?</strong> {p3.reason} Add 1 set to the first two weighted exercises today.
                <div className="mt-2 flex gap-2">
                  <Chip active={extra} onClick={() => setExtra(true)}>Yes, add the set</Chip>
                  <Chip active={!extra} onClick={() => setExtra(false)}>Not today</Chip>
                </div>
              </Note>
            )}
            {!p3.ok && phase.phase === 3 && wid !== 'SHORT' && <Note>{p3.reason}</Note>}
            <div className="flex flex-wrap gap-2">
              <Chip active={easy} onClick={() => setEasy((v) => !v)}>
                Very sore? Easy version
              </Chip>
              {wid !== 'SHORT' && (
                <Chip onClick={() => update((d) => void (d.schedule.short = [...new Set([...d.schedule.short, today])]))}>Switch to SHORT (40 min)</Chip>
              )}
              {wid === 'SHORT' && state.schedule.short.includes(today) && (
                <Chip onClick={() => update((d) => void (d.schedule.short = d.schedule.short.filter((x) => x !== today)))}>Back to the full workout</Chip>
              )}
              {hasPullups && (
                <Chip active={!!state.pullup.noBar} onClick={() => update((d) => void (d.pullup.noBar = !d.pullup.noBar))}>
                  No safe bar today
                </Chip>
              )}
            </div>
            {easy && <p className="text-[13px] text-muted">Easy version: 1 fewer set per exercise and lighter weights.</p>}
            <button className="min-h-11 text-sm font-bold text-muted underline" onClick={() => update((d) => void (d.schedule.noGym = [...new Set([...d.schedule.noGym, today])]))}>
              Not going today? Mark as no gym
            </button>
          </>
        )}
      </div>
    </Card>
  )
}

function PostureCard() {
  const { update, today, state, active } = useStore()
  const doneToday = state.sessions.some((s) => s.workoutId === 'POSTURE' && s.date === today && s.status !== 'active')
  const activePosture = active?.workoutId === 'POSTURE' ? active : undefined
  const start = () => {
    if (activePosture) return go('workout')
    update((d) => {
      const s = buildSession(d, { date: today, workoutId: 'POSTURE' })
      d.sessions.push(s)
      d.activeId = s.id
    })
    go('workout')
  }
  return (
    <Card title="12-minute posture routine" action={doneToday ? <span className="text-sm font-bold text-good">Done today</span> : null}>
      <p className="mb-3 text-sm text-muted">No equipment. Opens your chest and wakes up your upper back after long study hours.</p>
      <div className="divide-y divide-line">
        {POSTURE.map((p) => (
          <div key={p.ex} className="flex items-center gap-3 py-2">
            <div className="h-14 w-14 shrink-0 rounded-xl bg-surface-2">
              <ExerciseAnimation exerciseId={p.ex} controls={false} forceStatic className="h-full" />
            </div>
            <div className="flex-1">
              <div className="text-[15px] font-semibold">{EXERCISES[p.ex].name}</div>
              <div className="text-[13px] text-muted">
                {p.sets > 1 ? `${p.sets} x ` : ''}
                {p.min} {p.unit === 'sec' ? 'sec' : ''}
                {p.perSide ? ' each side' : ''}
              </div>
            </div>
          </div>
        ))}
      </div>
      <Button variant={doneToday ? 'secondary' : 'primary'} size="lg" className="mt-3 w-full" onClick={start}>
        {activePosture ? 'Continue routine' : doneToday ? 'Do it again' : 'Start posture routine'}
      </Button>
      {today === PLAN_END && <p className="mt-2 text-sm text-muted">Last day of the plan.</p>}
    </Card>
  )
}
