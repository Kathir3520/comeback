import { cycleLength, poseAt, type AnimDef } from './defs'
import { GROUND, footPoints, solve } from './rig'

/**
 * Automatic checks for an animation across one loop:
 * - hands and feet on IK targets actually reach them (no floating grip),
 * - nothing sinks below the floor,
 * - nothing jumps between frames.
 */
export function checkAnim(d: AnimDef, samples = 60): string[] {
  const out = new Set<string>()
  const total = cycleLength(d)
  let prev: ReturnType<typeof solve> | null = null
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * total
    const s = solve(poseAt(d, t), d.view)
    for (const [name, l] of [['near hand', s.armN], ['far hand', s.armF], ['near foot', s.legN], ['far foot', s.legF]] as const) {
      if (l.miss > 1.2) out.add(`${name} misses its target by ${l.miss.toFixed(1)} at ${t.toFixed(2)}s`)
    }
    if (d.ground !== false) {
      for (const [name, l] of [['near foot', s.legN], ['far foot', s.legF]] as const) {
        const f = footPoints(l, d.view)
        if (Math.max(f.toe[1], f.heel[1]) + f.w / 2 > GROUND + 2.5) out.add(`${name} sinks into the floor at ${t.toFixed(2)}s`)
      }
      for (const [name, p] of [['near knee', s.legN.mid], ['far knee', s.legF.mid], ['near elbow', s.armN.mid], ['far elbow', s.armF.mid], ['head', s.head], ['hip', s.hip]] as const) {
        if (p[1] > GROUND + 1) out.add(`${name} below the floor at ${t.toFixed(2)}s`)
      }
    }
    if (prev) {
      const jump = Math.max(
        dist(prev.armN.tip, s.armN.tip),
        dist(prev.legN.end, s.legN.end),
        dist(prev.armN.mid, s.armN.mid),
        dist(prev.legN.mid, s.legN.mid),
      )
      const dt = total / samples
      if (jump > 130 * dt + 6) out.add(`sudden jump of ${jump.toFixed(0)} units at ${t.toFixed(2)}s`)
    }
    prev = s
  }
  return [...out]
}

const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
