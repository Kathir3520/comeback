import { useEffect, useRef, useState } from 'react'
import { EXERCISES, animIdOf } from '../data/exercises'
import type { MuscleKey } from '../data/types'
import { ANIMS, poseAt, startEnd, type AnimDef } from './defs'
import { EquipBack, EquipFront, FigureSVG } from './Figure'
import { GROUND, solve, type Pose } from './rig'

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

function Scene({ def, pose, muscles, title }: { def: AnimDef; pose: Pose; muscles: MuscleKey[]; title?: string }) {
  const s = solve(pose, def.view)
  const [x, y, w, h] = def.box
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="block h-full w-full" role="img" aria-label={title}>
      <defs>
        <linearGradient id="torsoShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {def.ground !== false && (
        <g>
          <rect x={x - 20} y={GROUND} width={w + 40} height={40} fill="var(--eq-floor)" />
          <line x1={x - 20} y1={GROUND} x2={x + w + 20} y2={GROUND} stroke="var(--eq-floor-line)" strokeWidth={1.5} />
          <ellipse cx={s.hip[0] + 4} cy={GROUND + 1} rx={34} ry={3} fill="#000" fillOpacity={0.08} />
        </g>
      )}
      {def.equip.map((e, i) => (
        <EquipBack key={i} e={e} />
      ))}
      <FigureSVG s={s} muscles={muscles} props={def.props} />
      {def.equip.map((e, i) => (
        <EquipFront key={`f${i}`} e={e} s={s} />
      ))}
    </svg>
  )
}

/** Shared animation clock so many figures stay light. */
function useClock(running: boolean, speed: number): number {
  const [t, setT] = useState(0)
  const last = useRef<number | null>(null)
  const acc = useRef(0)
  useEffect(() => {
    if (!running) {
      last.current = null
      return
    }
    let raf = 0
    const tick = (now: number) => {
      if (last.current !== null) acc.current += ((now - last.current) / 1000) * speed
      last.current = now
      setT(acc.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      last.current = null
    }
  }, [running, speed])
  return t
}

export function musclesFor(exerciseId: string): MuscleKey[] {
  return EXERCISES[exerciseId]?.muscles ?? []
}

export function AnimFrame({ animId, pose, muscles, title }: { animId: string; pose?: Pose; muscles: MuscleKey[]; title?: string }) {
  const def = ANIMS[animId]
  if (!def) return null
  return <Scene def={def} pose={pose ?? def.keys[0]} muscles={muscles} title={title} />
}

interface Props {
  exerciseId: string
  /** Show pause and slow-motion buttons. */
  controls?: boolean
  className?: string
  forceStatic?: boolean
  externalTime?: number
}

export function ExerciseAnimation({ exerciseId, controls = true, className = '', forceStatic, externalTime }: Props) {
  const reduced = usePrefersReducedMotion()
  const [paused, setPaused] = useState(false)
  const [slow, setSlow] = useState(false)
  const animId = animIdOf(exerciseId)
  const def = ANIMS[animId]
  const muscles = musclesFor(exerciseId)
  const staticMode = reduced || forceStatic
  const t = useClock(!staticMode && !paused && externalTime === undefined, slow ? 0.4 : 1)
  const name = EXERCISES[exerciseId]?.name ?? exerciseId

  if (!def) return <div className={`grid place-items-center text-sm text-muted ${className}`}>No animation</div>

  if (staticMode) {
    const [a, b] = startEnd(def)
    const same = def.keys.length === 1
    return (
      <div className={`grid ${same ? 'grid-cols-1' : 'grid-cols-2'} gap-2 ${className}`}>
        <figure className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1">
            <Scene def={def} pose={a} muscles={muscles} title={`${name}, start position`} />
          </div>
          <figcaption className="text-center text-xs font-semibold text-muted">{same ? 'Hold' : 'Start'}</figcaption>
        </figure>
        {!same && (
          <figure className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1">
              <Scene def={def} pose={b} muscles={muscles} title={`${name}, end position`} />
            </div>
            <figcaption className="text-center text-xs font-semibold text-muted">End</figcaption>
          </figure>
        )}
      </div>
    )
  }

  const pose = poseAt(def, externalTime ?? t)
  return (
    <div className={`relative ${className}`}>
      <Scene def={def} pose={pose} muscles={muscles} title={`${name} animation`} />
      {def.label && <span className="absolute left-2 top-2 rounded-full bg-surface/80 px-2 py-0.5 text-[11px] font-semibold text-muted">{def.label}</span>}
      {controls && (
        <div className="absolute bottom-2 right-2 flex gap-2">
          <button
            type="button"
            onClick={() => setSlow((v) => !v)}
            aria-pressed={slow}
            className={`h-11 rounded-full px-3 text-xs font-bold shadow-sm ring-1 ring-line ${slow ? 'bg-accent text-on-accent' : 'bg-surface/90 text-ink'}`}
          >
            Slow
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            className="grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-ink shadow-sm ring-1 ring-line"
          >
            {paused ? (
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><rect x="3" y="2.5" width="3.5" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3.5" height="11" rx="1" fill="currentColor" /></svg>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
