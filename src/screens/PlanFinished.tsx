import { Button, Card, Label, Note } from '../components/ui'
import { EXERCISES } from '../data/exercises'
import { PLAN_END, PLAN_START } from '../data/schedule'
import { isWorkoutSession, plannedDays } from '../lib/plan'
import { bestLift, fmtKg } from '../lib/progression'
import { go } from '../lib/route'
import { useStore } from '../store'

/** Shown on Today after 21 March 2027. */
export function PlanFinished() {
  const { state } = useStore()
  const done = state.sessions.filter((s) => isWorkoutSession(s) && s.status !== 'active' && s.plannedDate >= PLAN_START && s.plannedDate <= PLAN_END)
  const planned = plannedDays(PLAN_START, PLAN_END, state.schedule).filter((d) => d.workout).length
  const best = new Map<string, { weight: number; reps: number }>()
  for (const s of done)
    for (const it of s.items) {
      if (EXERCISES[it.exerciseId]?.log !== 'weight' || it.kind === 'warmup') continue
      const b = bestLift(it.log.filter((l) => !!l))
      const cur = best.get(it.exerciseId)
      if (b && b.weight > 0 && (!cur || b.weight > cur.weight || (b.weight === cur.weight && b.reps > cur.reps))) best.set(it.exerciseId, b)
    }
  const top = ['flat-db-press', 'incline-db-press', 'one-arm-row', 'goblet-squat', 'rdl', 'seated-shoulder-press'].filter((id) => best.has(id))
  const first = state.checkins[0]
  const lastC = state.checkins[state.checkins.length - 1]
  return (
    <div className="space-y-4">
      <div>
        <Label>28 Dec - 21 Mar</Label>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Plan finished</h1>
        <p className="mt-1 text-[15px] text-muted">You came back and kept showing up. Here is what you built.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <div className="tnum text-4xl font-extrabold">
            {done.length}
            <span className="text-lg text-muted">/{planned}</span>
          </div>
          <div className="text-xs font-bold text-muted">sessions done</div>
        </Card>
        <Card>
          <div className="tnum text-4xl font-extrabold">{state.pullup.pullUp ? 'Yes' : `Stage ${state.pullup.stage}`}</div>
          <div className="text-xs font-bold text-muted">{state.pullup.pullUp ? 'first pull-up done' : 'pull-up path'}</div>
        </Card>
      </div>
      {top.length > 0 && (
        <Card title="Best lifts">
          <ul className="space-y-1.5 text-[15px]">
            {top.map((id) => (
              <li key={id} className="flex justify-between">
                <span>{EXERCISES[id].name}</span>
                <span className="tnum font-extrabold">
                  {fmtKg(best.get(id)!.weight)} x {best.get(id)!.reps}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {first && lastC && first !== lastC && (
        <Card title="Push-ups in one go">
          <p className="tnum text-[15px]">
            {first.pushups} then, {lastC.pushups} now.
          </p>
        </Card>
      )}
      <Note>Keep going with the same A, B, C, D rotation. Add a little weight or a rep when sets feel Easy or Good, and keep the pull-up practice.</Note>
      <Button variant="secondary" size="lg" className="w-full" onClick={() => go('progress')}>
        See all progress
      </Button>
    </div>
  )
}
