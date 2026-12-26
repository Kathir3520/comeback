import { useMemo, useRef, useState } from 'react'
import { Button, Card, Chip, Label, Note, Stepper } from '../components/ui'
import { EXERCISES } from '../data/exercises'
import { PLAN_END, PLAN_START } from '../data/schedule'
import type { ISODate } from '../data/types'
import { addDays, diffDays, formatShort, weekStart } from '../lib/date'
import { completedFor, isWorkoutSession, plannedDays } from '../lib/plan'
import { bestLift, fmtKg } from '../lib/progression'
import type { CheckIn } from '../lib/state'
import { exportJSON, importJSON } from '../lib/storage'
import { useStore } from '../store'

export const CHECKIN_EVERY_DAYS = 14

export function checkinDue(checkins: CheckIn[], today: ISODate): boolean {
  if (today < PLAN_START) return false
  const last = checkins[checkins.length - 1]
  return !last || diffDays(last.date, today) >= CHECKIN_EVERY_DAYS
}

export default function Progress() {
  const { state, today } = useStore()
  const weeks = useMemo(() => {
    const out: { start: ISODate; planned: number; done: number; avg?: number }[] = []
    const end = today < PLAN_END ? today : PLAN_END
    for (let w = weekStart(PLAN_START); w <= end; w = addDays(w, 7)) {
      const we = addDays(w, 6)
      const planned = plannedDays(w < PLAN_START ? PLAN_START : w, we > PLAN_END ? PLAN_END : we, state.schedule)
      const done = planned.filter((p) => completedFor(p.date, state.sessions)).length
      const ws = Object.entries(state.bodyWeight).filter(([d]) => d >= w && d <= we).map(([, v]) => v)
      out.push({ start: w, planned: planned.length, done, avg: ws.length ? ws.reduce((a, b) => a + b, 0) / ws.length : undefined })
    }
    return out.slice(-12)
  }, [state.schedule, state.sessions, state.bodyWeight, today])

  const lifts = useMemo(() => {
    const best = new Map<string, { weight: number; reps: number; date: ISODate }>()
    let hang = 0
    for (const s of state.sessions) {
      if (s.status === 'active' && s.id !== state.activeId) continue
      for (const it of s.items) {
        const ex = EXERCISES[it.exerciseId]
        const sets = it.log.filter((l) => !!l)
        if (it.exerciseId === 'dead-hang') hang = Math.max(hang, ...sets.map((l) => l.seconds ?? 0))
        if (ex?.log !== 'weight' || it.kind === 'warmup') continue
        const b = bestLift(sets)
        const cur = best.get(it.exerciseId)
        if (b && b.weight > 0 && (!cur || b.weight > cur.weight || (b.weight === cur.weight && b.reps > cur.reps))) best.set(it.exerciseId, { ...b, date: s.date })
      }
    }
    return { best: [...best.entries()].sort((a, b) => (EXERCISES[a[0]].name < EXERCISES[b[0]].name ? -1 : 1)), hang }
  }, [state.sessions, state.activeId])

  const totalDone = state.sessions.filter((s) => isWorkoutSession(s) && s.status !== 'active').length

  return (
    <div className="space-y-4">
      <div>
        <Label>Progress</Label>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Your comeback</h1>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat value={totalDone} label="workouts done" />
        <Stat value={state.pullup.pullUp ? 'Done' : state.pullup.stage} label={state.pullup.pullUp ? 'first pull-up' : 'pull-up stage'} />
        <Stat value={lifts.hang ? `${lifts.hang}s` : '-'} label="longest hang" />
      </div>

      <BodyWeight />

      <Card title="Weekly average body weight">
        <LineChart points={weeks.map((w) => ({ x: formatShort(w.start), y: w.avg }))} unit="kg" />
      </Card>

      <Card title="Sessions done each week">
        <Bars weeks={weeks} />
      </Card>

      <CheckIns />

      <Card title="Best lifts">
        {lifts.best.length ? (
          <ul className="divide-y divide-line">
            {lifts.best.map(([id, b]) => (
              <li key={id} className="flex items-center justify-between py-2 text-[15px]">
                <span className="min-w-0 truncate pr-2">{EXERCISES[id].name}</span>
                <span className="tnum shrink-0 font-extrabold">
                  {fmtKg(b.weight)} x {b.reps}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted">Your best weight for each exercise shows here after your first workout.</p>
        )}
      </Card>

      <Backup />
    </div>
  )
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
      <div className="tnum text-[26px] leading-none font-extrabold">{value}</div>
      <div className="mt-1 text-[11px] leading-tight font-bold text-muted">{label}</div>
    </div>
  )
}

function BodyWeight() {
  const { state, update, today } = useStore()
  const latest = Object.entries(state.bodyWeight).sort((a, b) => (a[0] < b[0] ? 1 : -1))[0]
  const [w, setW] = useState<number | undefined>(state.bodyWeight[today] ?? latest?.[1] ?? 61)
  const saved = state.bodyWeight[today]
  return (
    <Card title="Body weight">
      <p className="mb-3 text-[13px] text-muted">Optional. Weigh in the morning if you like. The weekly average matters more than one day.</p>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Stepper label="kg today" value={w} onChange={setW} step={0.1} />
        </div>
        <Button variant={saved === w ? 'secondary' : 'primary'} className="h-14" onClick={() => w && update((d) => void (d.bodyWeight[today] = Math.round(w * 10) / 10))}>
          {saved === w ? 'Saved' : 'Save'}
        </Button>
      </div>
    </Card>
  )
}

function LineChart({ points, unit }: { points: { x: string; y?: number }[]; unit: string }) {
  const vals = points.filter((p) => p.y !== undefined).map((p) => p.y!)
  if (vals.length === 0) return <p className="text-[15px] text-muted">Log your weight a few times to see the weekly average.</p>
  const W = 320
  const H = 120
  const min = Math.min(...vals) - 0.5
  const max = Math.max(...vals) + 0.5
  const n = points.length
  const xy = (i: number, y: number) => [16 + (i * (W - 32)) / Math.max(1, n - 1), 10 + (1 - (y - min) / (max - min)) * (H - 30)] as const
  const pts = points.map((p, i) => (p.y === undefined ? null : xy(i, p.y))).filter(Boolean) as (readonly [number, number])[]
  const last = vals[vals.length - 1]
  return (
    <div>
      <div className="tnum text-3xl font-extrabold">
        {last.toFixed(1)} <span className="text-base text-muted">{unit} this week</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label="Weekly average body weight chart">
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4" fill="var(--color-accent)" />
        ))}
        {points.map((p, i) =>
          i % Math.ceil(n / 4) === 0 || i === n - 1 ? (
            <text key={i} x={xy(i, min)[0]} y={H - 4} textAnchor="middle" fontSize="10" fill="var(--color-muted)">
              {p.x}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  )
}

function Bars({ weeks }: { weeks: { start: ISODate; planned: number; done: number }[] }) {
  if (!weeks.length) return <p className="text-[15px] text-muted">Your first week starts on {formatShort(PLAN_START)}.</p>
  const maxP = Math.max(4, ...weeks.map((w) => w.planned))
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5">
        {weeks.map((w) => (
          <div key={w.start} className="flex flex-1 flex-col items-center gap-1">
            <div className="tnum text-[11px] font-bold">
              {w.done}/{w.planned}
            </div>
            <div className="relative w-full rounded-md bg-surface-2" style={{ height: `${(w.planned / maxP) * 88 + 4}px` }}>
              <div className="absolute inset-x-0 bottom-0 rounded-md bg-good" style={{ height: w.planned ? `${(w.done / w.planned) * 100}%` : 0 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {weeks.map((w, i) => (
          <div key={w.start} className="flex-1 text-center text-[9.5px] font-semibold text-muted">
            {i % 2 === 0 || weeks.length < 7 ? formatShort(w.start).replace(/^\w+ /, '') : ''}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-muted">Green is done, grey is planned. Exam weeks have fewer sessions on purpose.</p>
    </div>
  )
}

function CheckIns() {
  const { state, update, today } = useStore()
  const due = checkinDue(state.checkins, today)
  const last = state.checkins[state.checkins.length - 1]
  const [open, setOpen] = useState(false)
  const [c, setC] = useState<CheckIn>({ date: today, weight: state.bodyWeight[today], pushups: last?.pushups ?? 3 })
  const save = () => {
    update((d) => {
      d.checkins = d.checkins.filter((x) => x.date !== today)
      d.checkins.push({ ...c, date: today })
      d.checkins.sort((a, b) => (a.date < b.date ? -1 : 1))
      if (c.weight) d.bodyWeight[today] = c.weight
    })
    setOpen(false)
  }
  return (
    <Card title="Check-in every two weeks" action={due ? <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-on-accent">Due</span> : undefined}>
      {!open ? (
        <>
          <p className="text-[14px] text-muted">
            {last ? `Last check-in ${formatShort(last.date)}. ` : ''}
            {due ? 'A quick check-in is due today.' : `Next one from ${formatShort(addDays(last!.date, CHECKIN_EVERY_DAYS))}.`}
          </p>
          <Button variant={due ? 'primary' : 'secondary'} className="mt-3 w-full" onClick={() => setOpen(true)}>
            {due ? 'Start check-in' : 'Check in anyway'}
          </Button>
        </>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Stepper label="body weight, kg" value={c.weight} onChange={(v) => setC({ ...c, weight: v })} step={0.1} />
            <Stepper label="push-ups in one go" value={c.pushups} onChange={(v) => setC({ ...c, pushups: v })} />
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold">Your trousers feel</div>
            <div className="flex gap-2">
              {(['loose', 'same', 'tight'] as const).map((t) => (
                <Chip key={t} active={c.trousers === t} onClick={() => setC({ ...c, trousers: t })}>
                  {t === 'loose' ? 'Looser' : t === 'same' ? 'Same' : 'Tighter'}
                </Chip>
              ))}
            </div>
          </div>
          <details>
            <summary className="cursor-pointer text-[13px] font-bold text-muted">Optional measurements (cm)</summary>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(['chest', 'waist', 'arm', 'thigh'] as const).map((k) => (
                <Stepper key={k} label={k} value={c[k]} onChange={(v) => setC({ ...c, [k]: v })} step={0.5} />
              ))}
            </div>
          </details>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save}>
              Save check-in
            </Button>
          </div>
        </div>
      )}
      {state.checkins.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {[...state.checkins].reverse().map((x) => (
            <li key={x.date} className="tnum flex flex-wrap justify-between gap-x-3 py-2 text-[14px]">
              <span className="font-bold">{formatShort(x.date)}</span>
              <span className="text-muted">
                {x.weight ? `${x.weight} kg · ` : ''}
                {x.pushups ?? 0} push-ups{x.trousers ? ` · trousers ${x.trousers === 'loose' ? 'looser' : x.trousers === 'tight' ? 'tighter' : 'same'}` : ''}
                {x.arm ? ` · arm ${x.arm}` : ''}
                {x.chest ? ` · chest ${x.chest}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Backup() {
  const { state, replace } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const doExport = () => {
    const blob = new Blob([exportJSON(state)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `comeback-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    setMsg({ ok: true, text: 'Backup file saved to your downloads.' })
  }
  const doImport = async (f?: File) => {
    if (!f) return
    try {
      const next = importJSON(await f.text())
      if (!window.confirm('Replace everything in the app with this backup?')) return
      replace(next)
      setMsg({ ok: true, text: 'Backup loaded.' })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'That file could not be loaded.' })
    }
  }
  return (
    <Card title="Backup">
      <p className="text-[14px] text-muted">Your data lives only on this device. Export a file now and then, and import it on a new phone. Photos are not included.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={doExport}>
          Export
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          Import
        </Button>
      </div>
      {msg && (
        <div className="mt-3">
          <Note tone={msg.ok ? 'good' : 'warn'}>{msg.text}</Note>
        </div>
      )}
      <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void doImport(e.target.files?.[0]); e.target.value = '' }} />
    </Card>
  )
}
