import { useEffect, useMemo, useRef, useState } from 'react'
import { ExerciseAnimation } from '../anim/ExerciseAnimation'
import { Button, Card, Chip, Icon, Label, Note, Sheet, Stepper } from '../components/ui'
import { EXERCISES, PUSHUP_LEVEL_NAMES, PUSHUP_LEVELS } from '../data/exercises'
import { PULLUP_CUES, PULLUP_SAFETY, SAFETY_NOTE } from '../data/pullup'
import type { HelpLevel, Rating } from '../data/types'
import { WRAP_UP_MINUTES, MAX_SESSION_MINUTES } from '../data/workouts'
import { formatDuration } from '../lib/date'
import { trainingPhase, workoutTitle } from '../lib/plan'
import { describeLast, lastPerformance, suggestNext } from '../lib/progression'
import { evaluateStage, stageInfo } from '../lib/pullupRules'
import { go } from '../lib/route'
import { finishSession, logSet, swapItem } from '../lib/session'
import type { LoggedSet, Session, SessionItem } from '../lib/state'
import { useStore } from '../store'
import { PhotoView } from './PhotoView'

function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* not supported */
  }
}

const GROUP: Record<SessionItem['kind'], string> = {
  warmup: 'Warm-up',
  pullup: 'Pull-up practice',
  exercise: 'Workout',
  cooldown: 'Cool-down',
  posture: 'Posture routine',
}

export default function Player() {
  const { state, active } = useStore()
  const lastDone = useMemo(() => [...state.sessions].filter((s) => s.status !== 'active').sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))[0], [state.sessions])
  const [summaryId, setSummaryId] = useState<string | null>(null)

  if (!active) {
    const s = summaryId ? state.sessions.find((x) => x.id === summaryId) : lastDone && Date.now() - (lastDone.endedAt ?? 0) < 6 * 3600 * 1000 ? lastDone : undefined
    if (s) return <Summary session={s} />
    return (
      <div className="space-y-4 pt-6 text-center">
        <p className="text-lg font-bold">No workout in progress.</p>
        <Button variant="primary" onClick={() => go('today')}>
          Back to Today
        </Button>
      </div>
    )
  }
  return <ActivePlayer session={active} onFinish={(id) => setSummaryId(id)} />
}

function ActivePlayer({ session, onFinish }: { session: Session; onFinish: (id: string) => void }) {
  const { update } = useStore()
  const now = useNow(1000)
  const elapsed = now - session.startedAt
  const minutes = elapsed / 60000
  const item = session.items[Math.min(session.index, session.items.length - 1)]
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [wrapDismissed, setWrapDismissed] = useState(false)
  const title = session.workoutId === 'POSTURE' ? 'Posture routine' : workoutTitle(session.workoutId)
  const cooldownIndex = session.items.findIndex((i) => i.kind === 'cooldown')

  const mutate = (fn: (s: Session, d: Parameters<Parameters<typeof update>[0]>[0]) => void) =>
    update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (s) fn(s, d)
    })

  const goTo = (i: number) =>
    mutate((s) => {
      s.index = Math.max(0, Math.min(s.items.length - 1, i))
      s.timer = undefined
    })

  const finish = (early: boolean) => {
    update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (s) finishSession(d, s, early)
    })
    onFinish(session.id)
    vibrate([80, 60, 80])
  }

  const isLast = session.index >= session.items.length - 1
  const showWrap = minutes >= WRAP_UP_MINUTES && !wrapDismissed && item.kind !== 'cooldown' && cooldownIndex >= 0

  return (
    <div className="pb-40">
      <div className="sticky top-0 z-30 -mx-4 bg-bg/95 px-4 pb-2 pt-2 backdrop-blur">
        <div className="flex items-center gap-2">
          <button onClick={() => go('today')} aria-label="Back to Today" className="grid h-11 w-11 place-items-center rounded-full bg-surface ring-1 ring-line">
            <Icon name="chevronLeft" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold text-muted">{title}</div>
            <div className={`tnum text-2xl leading-none font-extrabold ${minutes >= MAX_SESSION_MINUTES ? 'text-danger' : ''}`}>{formatDuration(elapsed)}</div>
          </div>
          <Button variant="ghost" onClick={() => setConfirmFinish(true)}>
            Finish
          </Button>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden>
          {session.items.map((it, i) => (
            <button
              key={it.key}
              tabIndex={-1}
              onClick={() => goTo(i)}
              className={`h-1.5 flex-1 rounded-full ${i === session.index ? 'bg-ink' : it.log.every(Boolean) && it.log.length ? 'bg-accent' : it.skipped ? 'bg-line' : 'bg-surface-2'}`}
            />
          ))}
        </div>
      </div>

      {showWrap && (
        <div className="mt-3">
          <Note tone="accent">
            <strong>80 minutes.</strong> Finish this exercise, then go to the cool-down. Keep the whole session under 90 minutes.
            <div className="mt-2 flex gap-2">
              <Button variant="primary" onClick={() => goTo(cooldownIndex)}>
                Go to cool-down
              </Button>
              <Button variant="ghost" onClick={() => setWrapDismissed(true)}>
                Finish this one first
              </Button>
            </div>
          </Note>
        </div>
      )}

      <ItemView key={item.key + item.exerciseId} session={session} item={item} index={session.index} mutate={mutate} onNext={() => (isLast ? finish(false) : goTo(session.index + 1))} isLast={isLast} />

      <RestBar session={session} mutate={mutate} />

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2 p-3">
          <Button variant="secondary" className="flex-1" disabled={session.index === 0} onClick={() => goTo(session.index - 1)}>
            Previous
          </Button>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => {
              mutate((s) => {
                const it = s.items[s.index]
                if (!it.log.some(Boolean)) it.skipped = true
                s.rest = undefined
                if (s.index < s.items.length - 1) s.index++
              })
              if (isLast) finish(false)
            }}
          >
            Skip
          </Button>
          <Button variant="primary" className="flex-1" onClick={() => (isLast ? finish(false) : goTo(session.index + 1))}>
            {isLast ? 'Finish' : 'Next'}
          </Button>
        </div>
      </nav>

      <Sheet open={confirmFinish} onClose={() => setConfirmFinish(false)} title="Finish workout?">
        <p className="text-[15px] text-muted">Everything you logged is saved. You can finish now even if some exercises are left.</p>
        <div className="mt-4 grid gap-2">
          <Button variant="primary" size="lg" onClick={() => finish(true)}>
            Finish early and save
          </Button>
          {cooldownIndex >= 0 && session.index < cooldownIndex && (
            <Button variant="secondary" size="lg" onClick={() => { goTo(cooldownIndex); setConfirmFinish(false) }}>
              Go to cool-down first
            </Button>
          )}
          <Button variant="ghost" size="lg" onClick={() => setConfirmFinish(false)}>
            Keep going
          </Button>
        </div>
      </Sheet>
    </div>
  )
}

type Mutate = (fn: (s: Session, d: import('../lib/state').AppState) => void) => void

function ItemView({ session, item, index, mutate, onNext, isLast }: { session: Session; item: SessionItem; index: number; mutate: Mutate; onNext: () => void; isLast: boolean }) {
  const { state } = useStore()
  const ex = EXERCISES[item.exerciseId]
  const [showPhoto, setShowPhoto] = useState(false)
  const last = useMemo(() => lastPerformance(state.sessions, item.exerciseId, session.id), [state.sessions, item.exerciseId, session.id])
  const lastText = describeLast(last, item.exerciseId)
  const allDone = item.log.length > 0 && item.log.every(Boolean)
  const firstOpen = item.log.findIndex((l) => !l)
  const [editing, setEditing] = useState<number | null>(null)
  const current = editing ?? (firstOpen === -1 ? null : firstOpen)
  const phase = trainingPhase(session.date)
  const swapName = item.swapId ? EXERCISES[item.exerciseId === item.swapId ? item.originalId : item.swapId]?.name : undefined
  const isPull = item.kind === 'pullup'
  const stage = stageInfo(session.pullupStage ?? state.pullup.stage)
  const pullItems = session.items.filter((i) => i.kind === 'pullup')
  const lastPull = isPull && pullItems[pullItems.length - 1]?.key === item.key
  const range = item.min === item.max ? `${item.min}` : `${item.min}-${item.max}`
  const unit = item.unit === 'sec' ? 'sec' : 'reps'
  const rateable = item.kind === 'exercise' || item.kind === 'pullup' || item.kind === 'posture'

  const nextTime = useMemo(() => {
    if (!allDone || !item.rating || item.kind === 'warmup' || item.kind === 'cooldown') return null
    return suggestNext({
      exerciseId: item.exerciseId,
      min: item.min,
      max: item.max,
      sets: item.sets,
      last: { date: session.date, sets: item.log.filter((l): l is LoggedSet => !!l), planned: item.sets, min: item.min, max: item.max, rating: item.rating },
      step: state.settings.step,
      date: session.date,
    })
  }, [allDone, item, session.date, state.settings.step])

  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-center justify-between">
        <Label>
          {GROUP[item.kind]}
          {isPull && !session.noBar ? ` · Stage ${stage.stage}` : ''} · {index + 1} of {session.items.length}
        </Label>
        {item.skipped && <span className="text-xs font-bold text-muted">Skipped</span>}
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        {showPhoto ? (
          <PhotoView exerciseId={item.exerciseId} />
        ) : (
          <ExerciseAnimation exerciseId={item.exerciseId} className="aspect-[4/3] w-full" />
        )}
        <button
          onClick={() => setShowPhoto((v) => !v)}
          className="absolute left-2 top-2 inline-flex h-11 items-center gap-1.5 rounded-full bg-surface/90 px-3 text-xs font-bold ring-1 ring-line"
        >
          <Icon name="camera" size={16} /> {showPhoto ? 'Animation' : 'My photo'}
        </button>
      </div>

      <div>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{ex?.name}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          <span className="font-bold text-accent">{item.target || ex?.target}</span>
          <span className="tnum font-bold">
            {item.sets} x {range} {unit}
            {item.perSide ? ' each side' : ''}
          </span>
          {item.rest > 0 && <span className="text-muted">Rest {item.rest >= 120 ? `${item.rest / 60} min` : `${item.rest} sec`}</span>}
        </div>
        {item.note && <p className="mt-1 text-sm text-muted">{item.note}</p>}
        {item.pushupPath && (
          <p className="mt-1 text-sm text-muted">
            Push-up path level: {PUSHUP_LEVEL_NAMES[PUSHUP_LEVELS.indexOf(item.exerciseId as never)] ?? 'Wall'}. 2 x 10 clean reps in 2 sessions moves you down a level.
          </p>
        )}
      </div>

      {isPull && !session.noBar && item.exerciseId !== 'slow-lat-pulldown' && (
        <Note>
          <strong>To pass Stage {stage.stage}:</strong> {stage.passText}
          <span className="mt-1 block text-[13px] text-muted">
            {PULLUP_CUES.join(' ')} {PULLUP_SAFETY}
          </span>
        </Note>
      )}

      {(item.kind === 'exercise' || item.kind === 'pullup') && (
        <div className="space-y-1.5 rounded-2xl bg-surface-2 p-3.5 text-[14px]">
          {lastText ? (
            <div>
              <span className="font-bold">Last time:</span> {lastText}
              {last?.rating ? ` · felt ${last.rating === 'hard' ? 'too hard' : last.rating}` : ''}
            </div>
          ) : (
            <div className="text-muted">First time logging this exercise.</div>
          )}
          {item.hint && ex?.log === 'weight' && <div>{item.hint}</div>}
          <div className="text-[13px] text-muted">
            Phase {phase.phase}: stop each set with about {phase.rir} good reps left.
          </div>
        </div>
      )}

      <div className="space-y-2">
        {item.log.map((l, i) =>
          i === current ? (
            <SetEditor key={i} item={item} setIndex={i} session={session} prev={i > 0 ? item.log[i - 1] : null} lastSets={last?.sets} onDone={(set) => {
              mutate((s, d) => logSet(d, s, index, i, set))
              setEditing(null)
              vibrate(40)
            }} />
          ) : (
            <button
              key={i}
              onClick={() => setEditing(i)}
              className={`flex min-h-13 w-full items-center justify-between rounded-2xl px-4 text-left ${l ? 'bg-surface ring-1 ring-line' : 'bg-surface-2 text-muted'}`}
            >
              <span className="text-sm font-bold">Set {i + 1}</span>
              <span className="tnum text-[15px] font-extrabold">{l ? setText(l, item) : 'Tap to log'}</span>
              {l && <Icon name="check" size={18} className="text-good" />}
            </button>
          ),
        )}
      </div>

      {allDone && rateable && (
        <Card title="How was it?">
          <div className="grid grid-cols-3 gap-2">
            {(['easy', 'good', 'hard'] as Rating[]).map((r) => (
              <Button
                key={r}
                variant={item.rating === r ? 'primary' : 'secondary'}
                size="lg"
                onClick={() => mutate((s) => void (s.items[index].rating = r))}
              >
                {r === 'easy' ? 'Easy' : r === 'good' ? 'Good' : 'Too hard'}
              </Button>
            ))}
          </div>
          {nextTime && <p className="mt-3 text-[14px]"><strong>Next time:</strong> {nextTime.text}</p>}
          {lastPull && item.rating && !session.noBar && <PullupToday session={session} />}
        </Card>
      )}

      {allDone && (
        <Button variant="primary" size="xl" className="w-full" onClick={onNext}>
          {isLast ? 'Finish workout' : 'Next exercise'}
        </Button>
      )}

      {ex && item.kind !== 'warmup' && item.kind !== 'cooldown' && (
        <details className="group rounded-2xl bg-surface p-4 ring-1 ring-line" open>
          <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between text-[15px] font-extrabold">
            How to do it <Icon name="chevronRight" size={18} className="transition group-open:rotate-90" />
          </summary>
          <ol className="mt-2 space-y-1.5">
            {ex.steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className="tnum grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-extrabold">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[14px]">
            <span className="font-bold text-danger">Common mistake:</span> {ex.mistake}
          </p>
        </details>
      )}
      {ex && (item.kind === 'warmup' || item.kind === 'cooldown') && (
        <p className="text-[15px] text-muted">{ex.steps.join(' ')}</p>
      )}

      {item.swapId && swapName && (
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => {
            if (item.log.some(Boolean) && !window.confirm('Swapping clears the sets logged for this exercise. Swap anyway?')) return
            mutate((s, d) => swapItem(d, s, index))
          }}
        >
          <Icon name="swap" size={18} /> Swap exercise: {swapName}
        </Button>
      )}
      <p className="text-[12px] text-muted">{SAFETY_NOTE}</p>
    </div>
  )
}

function setText(l: LoggedSet, item: SessionItem): string {
  const ex = EXERCISES[item.exerciseId]
  switch (ex?.log) {
    case 'weight':
      return `${l.weight ? `${l.weight} kg` : 'Bodyweight'} x ${l.reps ?? 0}`
    case 'time':
      return `${l.seconds ?? 0} sec${l.weight ? ` · ${l.weight} kg` : ''}`
    case 'reps-help':
      return `${l.reps ?? 0} reps · ${helpText(l.help)}`
    case 'reps-lower':
      return `${l.reps ?? 0} reps · ${l.lowerSec ?? 0}s lowering`
    case 'attempt':
      return l.result === 'pull' ? 'Pull-up!' : l.result === 'chin' ? 'Chin-up' : 'Not yet'
    default:
      return `${l.reps ?? 0} reps`
  }
}

const HELP: { v: HelpLevel; label: string }[] = [
  { v: 'more', label: 'More help' },
  { v: 'light', label: 'Light help' },
  { v: 'little', label: 'Very little' },
  { v: 'none', label: 'No help' },
]
const helpText = (h?: HelpLevel) => HELP.find((x) => x.v === h)?.label.toLowerCase() ?? 'some help'

function SetEditor({ item, setIndex, session, prev, lastSets, onDone }: { item: SessionItem; setIndex: number; session: Session; prev: LoggedSet | null; lastSets?: LoggedSet[]; onDone: (s: LoggedSet) => void }) {
  const { state, update } = useStore()
  const ex = EXERCISES[item.exerciseId]
  const existing = item.log[setIndex]
  const lastSame = lastSets?.[setIndex] ?? lastSets?.[lastSets.length - 1]
  const defWeight = existing?.weight ?? prev?.weight ?? state.memory[item.exerciseId] ?? item.hintWeight
  const [weight, setWeight] = useState<number | undefined>(item.kind === 'warmup' && defWeight ? Math.max(0, Math.round(defWeight / 2 / 2.5) * 2.5) : defWeight)
  const [reps, setReps] = useState<number>(existing?.reps ?? prev?.reps ?? lastSame?.reps ?? item.min)
  const [help, setHelp] = useState<HelpLevel>(existing?.help ?? prev?.help ?? 'light')
  const [lowerSec, setLowerSec] = useState<number>(existing?.lowerSec ?? prev?.lowerSec ?? 4)
  const [result, setResult] = useState<LoggedSet['result']>(existing?.result ?? 'none')
  const step = state.settings.step

  const save = () => {
    const base: LoggedSet = { doneAt: Date.now() }
    switch (ex?.log) {
      case 'weight':
        return onDone({ ...base, weight: weight ?? 0, reps })
      case 'reps-help':
        return onDone({ ...base, reps, help })
      case 'reps-lower':
        return onDone({ ...base, reps, lowerSec })
      case 'attempt':
        return onDone({ ...base, reps: result === 'none' ? 0 : 1, result })
      default:
        return onDone({ ...base, reps })
    }
  }

  if (ex?.log === 'time') return <TimedSet item={item} setIndex={setIndex} session={session} weightInit={defWeight} onDone={onDone} update={update} />

  const needsWeight = ex?.log === 'weight' && weight === undefined
  return (
    <div className="rounded-3xl bg-surface p-4 ring-2 ring-accent">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[15px] font-extrabold">Set {setIndex + 1}</span>
        {lastSame && <span className="text-[13px] text-muted">Last time: {setText(lastSame, item)}</span>}
      </div>
      {needsWeight && !item.hint && (
        <p className="mb-2 text-[13px] text-muted">
          Choose a weight you could lift for {item.max} reps with about {trainingPhase(session.date).rir} reps left. It will be remembered.
        </p>
      )}
      <div className={`grid gap-3 ${ex?.log === 'weight' || ex?.log === 'reps-lower' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {ex?.log === 'weight' && <Stepper label="kg per hand" value={weight} onChange={setWeight} step={step} big />}
        {ex?.log !== 'attempt' && <Stepper label={item.perSide ? 'reps each side' : 'reps'} value={reps} onChange={setReps} big />}
        {ex?.log === 'reps-lower' && <Stepper label="shortest lowering, sec" value={lowerSec} onChange={setLowerSec} big />}
      </div>
      {ex?.log === 'reps-help' && (
        <div className="mt-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Help from the legs</div>
          <div className="flex flex-wrap gap-2">
            {HELP.map((h) => (
              <Chip key={h.v} active={help === h.v} onClick={() => setHelp(h.v)}>
                {h.label}
              </Chip>
            ))}
          </div>
        </div>
      )}
      {ex?.log === 'attempt' && (
        <div className="grid gap-2">
          <Chip active={result === 'none'} onClick={() => setResult('none')}>Not yet</Chip>
          <Chip active={result === 'chin'} onClick={() => setResult('chin')}>Chin-up (palms facing me)</Chip>
          <Chip active={result === 'pull'} onClick={() => setResult('pull')}>Pull-up (palms away), full rep</Chip>
        </div>
      )}
      <Button variant="primary" size="xl" className="mt-4 w-full" disabled={needsWeight && !ex?.bodyweightOk} onClick={save}>
        <Icon name="check" /> {needsWeight && !ex?.bodyweightOk ? 'Choose a weight first' : 'Done'}
      </Button>
    </div>
  )
}

function TimedSet({ item, setIndex, session, weightInit, onDone, update }: { item: SessionItem; setIndex: number; session: Session; weightInit?: number; onDone: (s: LoggedSet) => void; update: ReturnType<typeof useStore>['update'] }) {
  const ex = EXERCISES[item.exerciseId]
  const running = session.timer && session.timer.key === item.key && session.timer.set === setIndex ? session.timer : undefined
  const now = useNow(200)
  const secs = running ? Math.floor((now - running.startedAt) / 1000) : 0
  const [manual, setManual] = useState<number>(item.log[setIndex]?.seconds ?? item.min)
  const [weight, setWeight] = useState<number | undefined>(weightInit)
  const buzzed = useRef({ min: false, max: false })
  useEffect(() => {
    if (!running) return
    if (secs >= item.min && !buzzed.current.min) {
      buzzed.current.min = true
      vibrate(200)
    }
    if (secs >= item.max && item.max > item.min && !buzzed.current.max) {
      buzzed.current.max = true
      vibrate([150, 80, 150])
    }
  }, [secs, running, item.min, item.max])
  const setTimer = (start: boolean) =>
    update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (!s) return
      s.rest = undefined
      s.timer = start ? { key: item.key, set: setIndex, startedAt: Date.now() } : undefined
    })
  const target = item.min === item.max ? `${item.min}` : `${item.min}-${item.max}`
  const pct = Math.min(1, secs / Math.max(1, item.max))
  return (
    <div className="rounded-3xl bg-surface p-4 ring-2 ring-accent">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[15px] font-extrabold">Set {setIndex + 1}</span>
        <span className="text-[13px] text-muted">Target {target} sec{item.perSide ? ' each side' : ''}</span>
      </div>
      <div className="flex flex-col items-center py-2">
        <div className="relative grid h-40 w-40 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-surface-2)" strokeWidth="8" />
            <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${pct * 276.5} 276.5`} />
          </svg>
          <div className="text-center">
            <div className="tnum text-5xl font-extrabold">{running ? formatDuration(secs * 1000) : formatDuration(manual * 1000)}</div>
            <div className="text-xs font-bold text-muted">{running ? (secs >= item.min ? 'Target reached' : 'Hold steady') : 'seconds'}</div>
          </div>
        </div>
      </div>
      {ex?.timedWeight && !running && (
        <div className="mb-3">
          <Stepper label="kg per hand (optional)" value={weight} onChange={setWeight} step={2.5} />
        </div>
      )}
      {running ? (
        <Button
          variant="primary"
          size="xl"
          className="w-full"
          onClick={() => {
            setTimer(false)
            onDone({ seconds: secs, weight: ex?.timedWeight ? weight : undefined, doneAt: Date.now() })
          }}
        >
          Stop and save {secs} sec
        </Button>
      ) : (
        <div className="grid gap-2">
          <Button variant="primary" size="xl" className="w-full" onClick={() => { buzzed.current = { min: false, max: false }; setTimer(true) }}>
            <Icon name="timer" /> Start timer
          </Button>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Stepper label="or enter seconds" value={manual} onChange={setManual} step={5} />
            </div>
            <Button variant="secondary" className="h-14" onClick={() => onDone({ seconds: manual, weight: ex?.timedWeight ? weight : undefined, doneAt: Date.now() })}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function RestBar({ session, mutate }: { session: Session; mutate: Mutate }) {
  const now = useNow(250)
  const rest = session.rest
  const left = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0
  const buzzed = useRef<number | null>(null)
  useEffect(() => {
    if (rest && left <= 0 && buzzed.current !== rest.endsAt) {
      buzzed.current = rest.endsAt
      vibrate([250, 120, 250])
    }
  }, [left, rest])
  if (!rest) return null
  const done = left <= 0
  return (
    <div className="fixed inset-x-0 bottom-[76px] z-40 px-3">
      <div className={`mx-auto flex max-w-xl items-center gap-3 rounded-3xl p-3 shadow-lg ${done ? 'bg-good text-white' : 'bg-ink text-bg'}`} role="timer" aria-live="polite">
        <div className="min-w-0 flex-1 pl-2">
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{done ? 'Rest done' : 'Rest'}</div>
          <div className="tnum text-4xl leading-none font-extrabold">{done ? 'Go' : formatDuration(left * 1000)}</div>
        </div>
        {!done && (
          <button onClick={() => mutate((s) => void (s.rest && (s.rest.endsAt += 15000)))} className="h-13 rounded-2xl bg-bg/15 px-4 text-[15px] font-extrabold">
            +15 sec
          </button>
        )}
        <button onClick={() => mutate((s) => void (s.rest = undefined))} className="h-13 rounded-2xl bg-bg/15 px-4 text-[15px] font-extrabold">
          {done ? 'Close' : 'Skip'}
        </button>
      </div>
    </div>
  )
}

function PullupToday({ session }: { session: Session }) {
  const { state } = useStore()
  const stage = session.pullupStage ?? state.pullup.stage
  const r = evaluateStage(stage, session.items.filter((i) => i.kind === 'pullup'))
  return (
    <div className="mt-3 rounded-2xl bg-surface-2 p-3">
      <div className="text-sm font-extrabold">Stage {stage} test today</div>
      <ul className="mt-1 space-y-1 text-[14px]">
        {r.checks.map((c) => (
          <li key={c.text} className="flex items-start gap-2">
            <span className={c.ok ? 'text-good' : 'text-muted'}>{c.ok ? 'Passed' : 'Not yet'}</span>
            <span>{c.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[13px] text-muted">Saved when you finish the workout. Two separate passing sessions move you up a stage.</p>
    </div>
  )
}

function Summary({ session }: { session: Session }) {
  const sum = session.summary
  const title = session.workoutId === 'POSTURE' ? 'Posture routine' : workoutTitle(session.workoutId)
  return (
    <div className="space-y-4 pt-4">
      <div>
        <Label>{session.status === 'ended' ? 'Finished early' : 'Workout complete'}</Label>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1 text-[15px] text-muted">Well done. One more rep than last time is how the comeback is built.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <div className="tnum text-4xl font-extrabold">{sum?.minutes ?? 0}</div>
          <div className="text-xs font-bold text-muted">minutes</div>
        </Card>
        <Card>
          <div className="tnum text-4xl font-extrabold">{sum?.setsDone ?? 0}</div>
          <div className="text-xs font-bold text-muted">sets done</div>
        </Card>
      </div>
      <Card title="New personal bests">
        {sum?.prs.length ? (
          <ul className="space-y-1.5">
            {sum.prs.map((p) => (
              <li key={p} className="text-[15px] font-semibold">
                {p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted">No new best today, and that is normal. Steady sessions add up.</p>
        )}
      </Card>
      {sum?.pullupMessage && <Note tone={sum.pullupMessage.includes('pull-up.') || sum.pullupMessage.includes('moved up') ? 'good' : 'muted'}>{sum.pullupMessage}</Note>}
      {sum?.pushupMessage && <Note tone="good">{sum.pushupMessage}</Note>}
      <Note>Creatine and {session.workoutId === 'POSTURE' ? 'your food' : 'whey'} at 5:45 pm. Drink some water now.</Note>
      <Button variant="primary" size="xl" className="w-full" onClick={() => go('today')}>
        Back to Today
      </Button>
    </div>
  )
}
