import { useMemo, useState } from 'react'
import { Button, Card, Chip, Icon, Note, Sheet } from '../components/ui'
import { EXERCISES } from '../data/exercises'
import { MARCH_START, PLAN_END, PLAN_START } from '../data/schedule'
import type { DayKind, ISODate } from '../data/types'
import { WORKOUTS, isPullupBlock } from '../data/workouts'
import { addDays, formatLong, formatShort, monthName, parseISO, toISO } from '../lib/date'
import { canAddExamDay, completedFor, moveBlockReason, workoutTitle, type DayPlan } from '../lib/plan'
import type { AddedDayType } from '../lib/state'
import { useStore } from '../store'

/** Colour for each kind of day. Every cell also shows a text label. */
const TONE: Record<DayKind | 'done' | 'missed', string> = {
  gym: 'bg-accent text-on-accent',
  done: 'bg-good text-white',
  missed: 'bg-danger/15 text-danger ring-1 ring-danger/40',
  rest: 'bg-surface text-muted ring-1 ring-line',
  holiday: 'bg-surface-2 text-ink ring-1 ring-line',
  cat1: 'bg-ink text-bg',
  cat2: 'bg-ink text-bg',
  fat: 'bg-ink text-bg',
  study: 'bg-warn/20 text-ink ring-1 ring-warn/50',
  class: 'bg-warn/20 text-ink ring-1 ring-warn/50',
  vibrance: 'bg-surface-2 text-ink ring-1 ring-line',
  nogym: 'bg-surface text-muted ring-1 ring-dashed ring-line',
  before: 'bg-transparent text-muted/60',
  finished: 'bg-transparent text-muted/60',
}

const LEGEND: [keyof typeof TONE, string][] = [
  ['gym', 'Gym'],
  ['done', 'Done'],
  ['missed', 'Missed'],
  ['rest', 'Rest'],
  ['cat1', 'Exam'],
  ['study', 'Study / class'],
  ['holiday', 'Holiday'],
]

const firstMonth = PLAN_START.slice(0, 7)
const lastMonth = PLAN_END.slice(0, 7)

function monthKey(d: ISODate) {
  return d.slice(0, 7)
}
function shiftMonth(m: string, n: number): string {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(y, mo - 1 + n, 1)
  return toISO(d).slice(0, 7)
}

export default function Calendar() {
  const { today, state, day: dayOf } = useStore()
  const startMonth = today < PLAN_START ? firstMonth : today > PLAN_END ? lastMonth : monthKey(today)
  const [month, setMonth] = useState(startMonth)
  const [open, setOpen] = useState<ISODate | null>(null)

  const cells = useMemo(() => {
    const first = `${month}-01`
    const lead = (parseISO(first).getDay() + 6) % 7 // Monday first
    const out: (ISODate | null)[] = Array(lead).fill(null)
    for (let d = first; monthKey(d) === month; d = addDays(d, 1)) out.push(d)
    return out
  }, [month])

  const [y, m] = month.split('-').map(Number)
  const marchShown = month === MARCH_START.slice(0, 7)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-2xl font-extrabold tracking-tight">
          {monthName(m - 1)} {y}
        </h1>
        <button aria-label="Previous month" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))} className="grid h-11 w-11 place-items-center rounded-full bg-surface ring-1 ring-line disabled:opacity-30">
          <Icon name="chevronLeft" />
        </button>
        <button aria-label="Next month" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))} className="grid h-11 w-11 place-items-center rounded-full bg-surface ring-1 ring-line disabled:opacity-30">
          <Icon name="chevronRight" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />
          const p = dayOf(d)
          const done = p.workout && completedFor(d, state.sessions)
          const tone = done ? 'done' : p.missed ? 'missed' : p.kind
          const label = done ? 'Done' : p.missed ? 'Missed' : p.kind === 'before' || p.kind === 'finished' ? '' : p.short
          return (
            <button
              key={d}
              onClick={() => setOpen(d)}
              className={`relative flex min-h-14 flex-col items-center justify-center rounded-xl px-0.5 py-1 ${TONE[tone]} ${d === today ? 'outline-2 outline-offset-1 outline-ink' : ''}`}
            >
              <span className="tnum text-[15px] leading-none font-extrabold">{Number(d.slice(8))}</span>
              {label && <span className="mt-1 max-w-full truncate text-[9.5px] leading-none font-bold">{label}</span>}
              {p.provisional && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-label="provisional" />}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {LEGEND.map(([k, l]) => (
          <span key={k} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted">
            <span className={`h-3.5 w-3.5 rounded ${TONE[k]}`} />
            {l}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-muted" /> Provisional
        </span>
      </div>

      {marchShown && <MarchCard />}

      <Note>Tap a day to see its workout, move a session, mark it missed or no gym, or add CAT 2, FAT or holiday dates.</Note>

      <DaySheet date={open} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  )
}

function MarchCard() {
  const { state, update } = useStore()
  return (
    <Card title="March is provisional">
      <p className="text-[14px] text-muted">
        March sessions (Mon A, Wed B, Fri C, Sat D) are provisional until you add your CAT 2 and FAT dates. Add them by tapping each exam day, then confirm here.
      </p>
      <Button
        variant={state.schedule.marchConfirmed ? 'secondary' : 'primary'}
        className="mt-3 w-full"
        onClick={() => update((d) => void (d.schedule.marchConfirmed = !d.schedule.marchConfirmed))}
      >
        {state.schedule.marchConfirmed ? 'Exam dates added. Undo' : 'I have added my exam dates'}
      </Button>
    </Card>
  )
}

function DaySheet({ date, onClose, onOpen }: { date: ISODate | null; onClose: () => void; onOpen: (d: ISODate) => void }) {
  const { state, update, day: dayOf, today } = useStore()
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!date)
    return (
      <Sheet open={false} onClose={onClose} title="">
        {null}
      </Sheet>
    )
  const p = dayOf(date)
  const done = completedFor(date, state.sessions)
  const edits = state.schedule
  const close = () => {
    setMoving(false)
    setError(null)
    onClose()
  }

  const toggle = (list: 'missed' | 'noGym' | 'short', on: boolean, d = date) =>
    update((s) => {
      const arr = s.schedule[list]
      const i = arr.indexOf(d)
      if (on && i < 0) arr.push(d)
      if (!on && i >= 0) arr.splice(i, 1)
    })
  const setAdded = (t: AddedDayType | null) =>
    update((s) => {
      if (t) s.schedule.added[date] = t
      else delete s.schedule.added[date]
    })

  return (
    <Sheet open onClose={close} title={formatLong(date)}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface-2 px-3 py-1 text-[13px] font-bold">{p.label}</span>
          {p.provisional && <span className="rounded-full bg-warn/20 px-3 py-1 text-[13px] font-bold">Provisional</span>}
          {done && <span className="rounded-full bg-good/15 px-3 py-1 text-[13px] font-bold text-good">Done</span>}
          {p.missed && <span className="rounded-full bg-danger/15 px-3 py-1 text-[13px] font-bold text-danger">Missed</span>}
          {p.note && <span className="rounded-full bg-surface-2 px-3 py-1 text-[13px] font-bold">{p.note}</span>}
        </div>

        {p.movedFrom && <p className="text-[14px] text-muted">Moved here from {formatShort(p.movedFrom)}.</p>}
        {p.movedTo && p.cancelled && (
          <p className="text-[14px] text-muted">
            {p.cancelled.workout} was moved to{' '}
            <button className="font-bold text-accent underline" onClick={() => onOpen(p.movedTo!)}>
              {formatShort(p.movedTo)}
            </button>
            .
          </p>
        )}
        {p.cancelled && p.cancelled.reason !== 'moved' && (
          <p className="text-[14px] text-muted">
            {p.cancelled.workout} was planned. {p.cancelled.reason === 'nogym' ? 'Marked as no gym.' : 'Exams come first, so there is no workout.'}
          </p>
        )}
        {(p.kind === 'cat1' || p.kind === 'cat2' || p.kind === 'fat') && <p className="text-[15px] font-bold">Study first, no gym today.</p>}

        {p.workout && <WorkoutPreview plan={p} />}

        {p.workout && !done && !moving && (
          <div className="grid gap-2">
            <Button variant="secondary" onClick={() => setMoving(true)}>
              Move this session
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant={p.missed ? 'primary' : 'secondary'} onClick={() => toggle('missed', !p.missed)}>
                {p.missed ? 'Undo missed' : 'Mark missed'}
              </Button>
              <Button variant="secondary" onClick={() => toggle('noGym', true)}>
                Mark no gym
              </Button>
            </div>
            <Button variant="ghost" onClick={() => toggle('short', p.workout !== 'SHORT')}>
              {p.workout === 'SHORT' ? 'Back to the full workout' : 'Switch to SHORT (45 min)'}
            </Button>
          </div>
        )}
        {moving && p.workout && (
          <MovePicker
            from={p.movedFrom ?? date}
            current={date}
            onPick={(to) => {
              const reason = moveBlockReason(to, edits)
              if (reason) return setError(reason)
              update((s) => {
                const origin = p.movedFrom ?? date
                if (to === origin) delete s.schedule.moves[origin]
                else s.schedule.moves[origin] = to
                s.schedule.missed = s.schedule.missed.filter((d) => d !== date)
              })
              setMoving(false)
              setError(null)
              onOpen(to)
            }}
            onCancel={() => {
              setMoving(false)
              setError(null)
            }}
            error={error}
          />
        )}
        {p.cancelled?.reason === 'nogym' && (
          <Button variant="secondary" className="w-full" onClick={() => toggle('noGym', false)}>
            Undo no gym
          </Button>
        )}
        {p.movedTo && (
          <Button variant="secondary" className="w-full" onClick={() => update((s) => void delete s.schedule.moves[date])}>
            Move it back here
          </Button>
        )}

        {canAddExamDay(date) && (
          <div>
            <div className="mb-2 text-sm font-bold">Add to this day</div>
            <div className="flex flex-wrap gap-2">
              {(['cat2', 'fat', 'holiday'] as AddedDayType[]).map((t) => (
                <Chip key={t} active={p.userAdded === t} onClick={() => setAdded(p.userAdded === t ? null : t)}>
                  {t === 'cat2' ? 'CAT 2 exam' : t === 'fat' ? 'FAT exam' : 'Holiday'}
                </Chip>
              ))}
            </div>
            {p.userAdded && <p className="mt-2 text-[13px] text-muted">Tap the highlighted one again to remove it.</p>}
          </div>
        )}
        {date === today && <p className="text-[13px] text-muted">This is today.</p>}
      </div>
    </Sheet>
  )
}

function WorkoutPreview({ plan }: { plan: DayPlan }) {
  const w = WORKOUTS[plan.workout!]
  return (
    <div className="rounded-2xl bg-surface-2 p-3.5">
      <div className="text-[16px] font-extrabold">{workoutTitle(plan.workout!)}</div>
      <div className="text-[13px] text-muted">
        About {w.minutes} min · 4:00 pm · 8-min warm-up and 4-min cool-down included
      </div>
      <ul className="mt-2 space-y-1 text-[14px]">
        {w.steps.map((it, i) =>
          isPullupBlock(it) ? (
            <li key={i}>Pull-up practice ({it.minutes} min)</li>
          ) : (
            <li key={i} className="flex justify-between gap-2">
              <span>{EXERCISES[it.ex]?.name}</span>
              <span className="tnum shrink-0 text-muted">
                {it.sets} x {it.min === it.max ? it.min : `${it.min}-${it.max}`}
                {it.unit === 'sec' ? ' sec' : ''}
              </span>
            </li>
          ),
        )}
      </ul>
    </div>
  )
}

function MovePicker({ from, current, onPick, onCancel, error }: { from: ISODate; current: ISODate; onPick: (d: ISODate) => void; onCancel: () => void; error: string | null }) {
  const { state } = useStore()
  const options: { d: ISODate; reason: string | null }[] = []
  for (let i = -3; i <= 7; i++) {
    const d = addDays(current, i)
    if (d === current || d < PLAN_START || d > PLAN_END) continue
    options.push({ d, reason: d === from ? null : moveBlockReason(d, state.schedule) })
  }
  return (
    <div className="rounded-2xl bg-surface-2 p-3.5">
      <div className="mb-2 text-sm font-bold">Move to which day?</div>
      <div className="grid grid-cols-2 gap-2">
        {options.map(({ d, reason }) => (
          <button
            key={d}
            onClick={() => onPick(d)}
            className={`min-h-12 rounded-xl px-3 text-left text-[14px] font-bold ring-1 ring-line ${reason ? 'bg-surface text-muted/60' : 'bg-surface'}`}
          >
            {formatShort(d)}
            {reason && <span className="block text-[11px] font-semibold">{reason.split(':')[0].replace('.', '')}</span>}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-[14px] font-semibold text-danger">{error}</p>}
      <Button variant="ghost" className="mt-2 w-full" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}
