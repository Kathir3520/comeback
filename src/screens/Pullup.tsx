import { ExerciseAnimation } from '../anim/ExerciseAnimation'
import { Button, Card, Chip, Label, Note } from '../components/ui'
import { EXERCISES, PUSHUP_LEVEL_NAMES, PUSHUP_LEVELS } from '../data/exercises'
import { NO_BAR_ALTERNATIVE, PASSES_NEEDED, PULLUP_BUILDERS, PULLUP_CUES, PULLUP_HONEST, PULLUP_SAFETY, PULLUP_STAGES, PUSHUP_PATH_TEXT } from '../data/pullup'
import { formatShort } from '../lib/date'
import { passCount, stageInfo } from '../lib/pullupRules'
import type { PullupState } from '../lib/state'
import { useStore } from '../store'

export default function Pullup() {
  const { state, update } = useStore()
  const st = state.pullup
  const info = stageInfo(st.stage)
  const passes = passCount(st)
  const next = st.stage < 5 ? stageInfo(st.stage + 1) : null
  const pushLevel = state.pushup.level
  const pushPasses = new Set(state.pushup.passes.filter((p) => p.level === pushLevel).map((p) => p.sessionId)).size

  return (
    <div className="space-y-4">
      <div>
        <Label>Pull-up path</Label>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          {st.pullUp ? 'First pull-up done' : `Stage ${st.stage} of 5`}
        </h1>
        <p className="mt-1 text-[16px] font-bold text-accent">{info.name}</p>
        {st.pullUp && <p className="mt-1 text-[15px] text-muted">On {formatShort(st.pullUp)}. Keep practising to make it two, then three.</p>}
        {st.chinUp && !st.pullUp && <p className="mt-1 text-[15px] text-muted">First chin-up on {formatShort(st.chinUp)}. A real milestone.</p>}
      </div>

      <Card title="Today's practice" action={<span className="text-[12px] font-bold text-muted">A and C, after warm-up</span>}>
        <p className="text-[15px]">{info.practiceText}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {info.items.map((it) => (
            <div key={it.ex} className="overflow-hidden rounded-2xl bg-surface-2">
              <ExerciseAnimation exerciseId={it.ex} className="aspect-[4/3] w-full" controls={false} />
              <div className="p-2.5">
                <div className="text-[13px] leading-tight font-extrabold">{EXERCISES[it.ex]?.name}</div>
                <div className="tnum text-[12px] text-muted">
                  {it.sets} x {it.min === it.max ? it.min : `${it.min}-${it.max}`} {it.unit === 'sec' ? 'sec' : 'reps'} · rest 90 sec
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="To pass this stage">
        <p className="text-[15px]">{info.passText}</p>
        <div className="mt-3 flex items-center gap-2">
          {Array.from({ length: PASSES_NEEDED }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-full ${i < passes ? 'bg-good' : 'bg-surface-2'}`} />
          ))}
          <span className="tnum ml-1 text-[14px] font-extrabold">
            {Math.min(passes, PASSES_NEEDED)}/{PASSES_NEEDED}
          </span>
        </div>
        <p className="mt-2 text-[13px] text-muted">
          {st.stage === 5 ? 'One clean pull-up is the goal.' : 'Pass in 2 separate sessions to move up. It depends on what you can do, not on the date.'}
        </p>
      </Card>

      {next && (
        <Card title={`Next: Stage ${next.stage}`}>
          <p className="text-[15px] font-bold">{next.name}</p>
          <p className="mt-1 text-[14px] text-muted">{next.practiceText}</p>
        </Card>
      )}

      <Card title="How to pull">
        <ul className="space-y-1.5 text-[15px]">
          {PULLUP_CUES.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] text-muted">{PULLUP_BUILDERS}</p>
      </Card>

      <Note>{PULLUP_HONEST}</Note>
      <Note tone="warn">{PULLUP_SAFETY}</Note>

      <Card title="No safe bar?">
        <p className="text-[14px] text-muted">{NO_BAR_ALTERNATIVE.text}</p>
        <Button
          variant={st.noBar ? 'primary' : 'secondary'}
          className="mt-3 w-full"
          onClick={() => update((d) => void (d.pullup.noBar = !d.pullup.noBar))}
        >
          {st.noBar ? 'Using the no-bar version. Switch back' : 'My gym has no safe bar'}
        </Button>
      </Card>

      <Card title="All stages">
        <ol className="space-y-2">
          {PULLUP_STAGES.map((s) => (
            <li key={s.stage} className={`rounded-2xl p-3 ${s.stage === st.stage ? 'bg-accent-soft ring-1 ring-accent' : 'bg-surface-2'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-extrabold">
                  {s.stage}. {s.name}
                </span>
                <span className="text-[12px] font-bold text-muted">{s.stage < st.stage || (s.stage === 5 && st.pullUp) ? 'Passed' : s.stage === st.stage ? 'Now' : ''}</span>
              </div>
              <p className="mt-0.5 text-[13px] text-muted">Pass: {s.passText}</p>
            </li>
          ))}
        </ol>
        <div className="mt-3">
          <div className="mb-1.5 text-[13px] font-bold text-muted">Set your stage by hand</div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Chip key={n} active={st.stage === n} onClick={() => update((d) => void (d.pullup.stage = n as PullupState['stage']))}>
                {n}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Push-up path">
        <p className="text-[14px] text-muted">{PUSHUP_PATH_TEXT}</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {PUSHUP_LEVELS.map((id, i) => (
            <button
              key={id}
              onClick={() => update((d) => void (d.pushup.level = i))}
              className={`min-h-14 rounded-xl px-1 text-[11.5px] leading-tight font-bold ${i === pushLevel ? 'bg-accent text-on-accent' : i < pushLevel ? 'bg-good/15 text-good' : 'bg-surface-2 text-muted'}`}
            >
              {PUSHUP_LEVEL_NAMES[i]}
            </button>
          ))}
        </div>
        <p className="tnum mt-2 text-[13px] text-muted">
          Now: {PUSHUP_LEVEL_NAMES[pushLevel]}. Passed 2 x 10 in {Math.min(pushPasses, PASSES_NEEDED)} of {PASSES_NEEDED} sessions. Tap a level to set it by hand.
        </p>
      </Card>
    </div>
  )
}
