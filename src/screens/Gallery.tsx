import { useMemo, useState } from 'react'
import { EXERCISE_LIST } from '../data/exercises'
import { ANIMS, cycleLength } from '../anim/defs'
import { ExerciseAnimation } from '../anim/ExerciseAnimation'
import { checkAnim } from '../anim/check'
import { animIdOf } from '../data/exercises'

/** Hidden page: every animation together, for checking. Open /gallery or #/gallery. */
export default function Gallery() {
  const [mode, setMode] = useState<'live' | 'start' | 'end'>(() => (new URLSearchParams(window.location.search).get('mode') as 'live' | 'start' | 'end') ?? 'live')
  const problems = useMemo(() => Object.values(ANIMS).flatMap((d) => {
    const list = checkAnim(d)
    return list.length ? [`${d.id}: ${list[0]}${list.length > 1 ? ` (+${list.length - 1} more)` : ''}`] : []
  }), [])
  const missing = EXERCISE_LIST.filter((e) => !ANIMS[animIdOf(e.id)])
  const params = new URLSearchParams(window.location.search)
  const only = params.get('only')?.split(',')
  const cols = Number(params.get('cols') ?? 0)
  const shown = only ? EXERCISE_LIST.filter((e) => only.includes(e.id)) : EXERCISE_LIST
  return (
    <div className="mx-auto max-w-6xl p-4">
      <h1 className="text-2xl font-extrabold">Animation gallery</h1>
      <p className="text-sm text-muted">
        {EXERCISE_LIST.length} exercises, {Object.keys(ANIMS).length} animations. Problems found: {problems.length + missing.length}
      </p>
      {(problems.length > 0 || missing.length > 0) && (
        <ul className="mt-2 list-disc pl-5 text-sm text-danger" data-testid="problems">
          {missing.map((m) => (
            <li key={m.id}>No animation: {m.id}</li>
          ))}
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <div className="my-3 flex gap-2">
        {(['live', 'start', 'end'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`h-11 rounded-full px-4 text-sm font-bold ${mode === m ? 'bg-accent text-on-accent' : 'bg-surface ring-1 ring-line'}`}>
            {m}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
        {shown.map((e) => {
          const def = ANIMS[animIdOf(e.id)]
          const t = mode === 'start' ? 0.01 : mode === 'end' && def ? def.holds[0] + def.durs[0] + 0.01 : undefined
          return (
            <div key={e.id} className="rounded-2xl bg-surface p-2 ring-1 ring-line">
              <div className="aspect-square">
                <ExerciseAnimation exerciseId={e.id} controls={false} className="h-full" externalTime={t} />
              </div>
              <div className="mt-1 text-xs font-bold leading-tight">{e.name}</div>
              <div className="text-[11px] text-muted">
                {e.id} · {def ? `${def.view} · ${cycleLength(def).toFixed(1)}s` : 'missing'}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
