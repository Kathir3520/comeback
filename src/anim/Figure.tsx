import type { MuscleKey } from '../data/types'
import { GROUND, SEG, add, footPoints, lerpV, mul, norm, rotD, sub, type LimbOut, type Skeleton, type V } from './rig'

// ---------- Equipment and props ----------

export type Equip =
  | { k: 'bench'; x1: number; x2: number; top?: number }
  | { k: 'incline'; from: V; to: V; seat?: [number, number, number] }
  | { k: 'box'; x1: number; x2: number; top: number }
  | { k: 'bar'; x: number; y: number }
  | { k: 'barFront'; x1: number; x2: number; y: number }
  | { k: 'pulldown'; pulley: V; seat: [number, number, number]; pad: V }
  | { k: 'wall'; x: number; w?: number }
  | { k: 'wallBack'; x1: number; x2: number }
  | { k: 'door'; x: number }
  | { k: 'mat'; x1: number; x2: number; y1: number; y2: number }
  | { k: 'seatFront'; x1: number; x2: number; top: number }
  | { k: 'padFront'; x1: number; x2: number; y1: number; y2: number }

export type DbStyle = 'end' | 'side' | 'vert'

export interface Props {
  db?: { N?: DbStyle; F?: DbStyle }
  goblet?: boolean
  towel?: boolean
  latBar?: V
}

export const BENCH_TOP = 182

const C = {
  skin: 'var(--fig-skin)',
  skinFar: 'var(--fig-skin-far)',
  shirt: 'var(--fig-shirt)',
  shirtFar: 'var(--fig-shirt-far)',
  shorts: 'var(--fig-shorts)',
  shortsFar: 'var(--fig-shorts-far)',
  hair: 'var(--fig-hair)',
  shoe: 'var(--fig-shoe)',
  muscle: 'var(--fig-muscle)',
  muscleFar: 'var(--fig-muscle-far)',
  metal: 'var(--eq-metal)',
  plate: 'var(--eq-plate)',
  plateFar: 'var(--eq-plate-far)',
  pad: 'var(--eq-pad)',
  frame: 'var(--eq-frame)',
  wall: 'var(--eq-wall)',
  floor: 'var(--eq-floor)',
  towel: 'var(--eq-towel)',
}

const LIGHT: V = [-0.55, -0.83]

function Cap({ a, b, w, color, shade = true }: { a: V; b: V; w: number; color: string; shade?: boolean }) {
  const d = norm(sub(b, a))
  let n: V = [-d[1], d[0]]
  if (n[0] * LIGHT[0] + n[1] * LIGHT[1] < 0) n = mul(n, -1)
  const hiA = add(a, mul(n, w * 0.2))
  const hiB = add(b, mul(n, w * 0.2))
  const loA = add(a, mul(n, -w * 0.3))
  const loB = add(b, mul(n, -w * 0.3))
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {shade && (
        <>
          <line x1={loA[0]} y1={loA[1]} x2={loB[0]} y2={loB[1]} stroke="#000" strokeOpacity={0.13} strokeWidth={w * 0.26} strokeLinecap="round" />
          <line x1={hiA[0]} y1={hiA[1]} x2={hiB[0]} y2={hiB[1]} stroke="#fff" strokeOpacity={0.22} strokeWidth={w * 0.28} strokeLinecap="round" />
        </>
      )}
    </g>
  )
}

const pts = (p: V[]) => p.map((q) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`).join(' ')

// ---------- Dumbbell ----------

function Dumbbell({ at, axis, style, far }: { at: V; axis: V; style: DbStyle; far?: boolean }) {
  const plate = far ? C.plateFar : C.plate
  if (style === 'end') {
    const back = add(at, [2.6, -2.4])
    return (
      <g>
        <circle cx={back[0]} cy={back[1]} r={7.6} fill={C.plateFar} />
        <circle cx={at[0]} cy={at[1]} r={7.6} fill={plate} />
        <circle cx={at[0]} cy={at[1]} r={2.4} fill={C.metal} />
      </g>
    )
  }
  const ax = norm(axis)
  const perp: V = [-ax[1], ax[0]]
  const p1 = add(at, mul(ax, 9))
  const p2 = add(at, mul(ax, -9))
  return (
    <g>
      <line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={C.metal} strokeWidth={3.4} strokeLinecap="round" />
      {[p1, p2].map((p, i) => {
        const a = add(p, mul(perp, 7))
        const b = add(p, mul(perp, -7))
        return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={plate} strokeWidth={6.5} strokeLinecap="round" />
      })}
    </g>
  )
}

function dbAxis(l: LimbOut, style: DbStyle): V {
  return style === 'vert' ? l.tipDir : rotD(l.tipDir, 90)
}

// ---------- Body parts ----------

function torsoOutline(s: Skeleton): V[] {
  const front = s.view === 'front'
  const widths = front ? [30, 27, 32, 37, 36] : [25, 22, 27, 28, 22]
  const at = [0, 0.33, 0.62, 0.86, 1]
  const width = (t: number) => {
    for (let i = 0; i < at.length - 1; i++)
      if (t <= at[i + 1]) {
        const k = (t - at[i]) / (at[i + 1] - at[i])
        return widths[i] + (widths[i + 1] - widths[i]) * k
      }
    return widths[widths.length - 1]
  }
  const left: V[] = []
  const right: V[] = []
  const N = 14
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const p = add(add(mul(s.hip, (1 - t) * (1 - t)), mul(s.ctrl, 2 * t * (1 - t))), mul(s.neck, t * t))
    const tan = norm(add(mul(sub(s.ctrl, s.hip), 2 * (1 - t)), mul(sub(s.neck, s.ctrl), 2 * t)))
    const n: V = [-tan[1], tan[0]]
    // In side view the chest sits a little forward of the spine line.
    const bias = front ? 0 : t > 0.45 ? (t - 0.45) * 5 : 0
    const w = width(t) / 2
    left.push(add(p, mul(n, w + bias)))
    right.push(add(p, mul(n, -w + bias)))
  }
  return [...left, ...right.reverse()]
}

function bezierAt(s: Skeleton, t: number): { p: V; n: V } {
  const p = add(add(mul(s.hip, (1 - t) * (1 - t)), mul(s.ctrl, 2 * t * (1 - t))), mul(s.neck, t * t))
  const tan = norm(add(mul(sub(s.ctrl, s.hip), 2 * (1 - t)), mul(sub(s.neck, s.ctrl), 2 * t)))
  return { p, n: [-tan[1], tan[0]] }
}

function Head({ s, color, neckMuscle }: { s: Skeleton; color: string; neckMuscle?: boolean }) {
  const r = SEG.HEAD
  const c = s.head
  const up = s.headDir
  const face: V = [-up[1], up[0]]
  const back = mul(face, -1)
  const neckTop = add(s.neck, mul(up, SEG.NECK + 2))
  const onCircle = (phi: number, rr = r + 0.6): V => {
    const a = (phi * Math.PI) / 180
    return add(c, add(mul(up, Math.cos(a) * rr), mul(s.view === 'front' ? face : back, Math.sin(a) * rr)))
  }
  const hair: V[] = []
  if (s.view === 'side') {
    for (let phi = -12; phi <= 150; phi += 9) hair.push(onCircle(phi))
    hair.push(add(c, add(mul(up, 1.5), mul(back, 3))))
  } else {
    for (let phi = -78; phi <= 78; phi += 8) hair.push(onCircle(phi))
    hair.push(add(c, mul(up, 3)))
  }
  const nose = add(add(c, mul(face, r - 0.6)), mul(up, -1.6))
  const ear = add(add(c, mul(back, 1.2)), mul(up, -1))
  const jaw = add(add(c, mul(face, 4.2)), mul(up, -5.6))
  return (
    <g>
      <Cap a={s.neck} b={neckTop} w={9} color={neckMuscle ? C.muscle : color} shade={false} />
      {s.view === 'side' && <circle cx={nose[0]} cy={nose[1]} r={2.7} fill={color} />}
      {s.view === 'side' && <circle cx={jaw[0]} cy={jaw[1]} r={7.2} fill={color} />}
      {s.view === 'front' && (
        <>
          <circle cx={c[0] - r + 0.5} cy={c[1] + 1} r={2.8} fill={color} />
          <circle cx={c[0] + r - 0.5} cy={c[1] + 1} r={2.8} fill={color} />
        </>
      )}
      <circle cx={c[0]} cy={c[1]} r={r} fill={color} />
      <circle cx={c[0] - 3} cy={c[1] - 3.5} r={r * 0.55} fill="#fff" fillOpacity={0.14} />
      <polygon points={pts(hair)} fill={C.hair} strokeLinejoin="round" stroke={C.hair} strokeWidth={1.5} />
      {s.view === 'side' && <circle cx={ear[0]} cy={ear[1]} r={2.3} fill="#000" fillOpacity={0.16} />}
    </g>
  )
}

function Arm({ l, far, db }: { l: LimbOut; far: boolean; db?: DbStyle }) {
  const skin = far ? C.skinFar : C.skin
  const sleeveEnd = add(l.root, mul(sub(l.mid, l.root), 0.42))
  const handEnd = add(l.end, mul(l.tipDir, SEG.HAND))
  return (
    <g>
      <Cap a={l.root} b={l.mid} w={11} color={skin} />
      <Cap a={l.root} b={sleeveEnd} w={12.5} color={far ? C.shirtFar : C.shirt} shade={false} />
      <Cap a={l.mid} b={l.end} w={9.4} color={skin} />
      {db && <Dumbbell at={l.tip} axis={dbAxis(l, db)} style={db} far={far} />}
      <Cap a={l.end} b={handEnd} w={9.6} color={skin} shade={false} />
    </g>
  )
}

function Leg({ l, far, view }: { l: LimbOut; far: boolean; view: 'side' | 'front' }) {
  const skin = far ? C.skinFar : C.skin
  const shortsEnd = add(l.root, mul(sub(l.mid, l.root), 0.5))
  const { heel, toe, w: footW } = footPoints(l, view)
  return (
    <g>
      <Cap a={l.root} b={l.mid} w={16} color={skin} />
      <Cap a={l.root} b={shortsEnd} w={17.5} color={far ? C.shortsFar : C.shorts} shade={false} />
      <Cap a={l.mid} b={l.end} w={12} color={skin} />
      <Cap a={heel} b={toe} w={footW} color={C.shoe} shade={false} />
    </g>
  )
}

// ---------- Muscles ----------

type Seg = 'ua' | 'fa' | 'th' | 'sh'
interface LimbMuscle {
  seg: Seg
  t0: number
  t1: number
  side: number // +1 anterior, -1 posterior, 0 centre
  w: number
}

const LIMB_MUSCLES: Partial<Record<MuscleKey, LimbMuscle[]>> = {
  frontDelt: [{ seg: 'ua', t0: 0.02, t1: 0.3, side: 0.6, w: 7 }],
  sideDelt: [{ seg: 'ua', t0: 0.0, t1: 0.32, side: 0, w: 9 }],
  rearDelt: [{ seg: 'ua', t0: 0.02, t1: 0.3, side: -0.6, w: 7 }],
  biceps: [{ seg: 'ua', t0: 0.34, t1: 0.85, side: 0.55, w: 6.5 }],
  triceps: [{ seg: 'ua', t0: 0.3, t1: 0.85, side: -0.55, w: 6.5 }],
  forearms: [{ seg: 'fa', t0: 0.08, t1: 0.7, side: 0, w: 6.5 }],
  quads: [{ seg: 'th', t0: 0.12, t1: 0.86, side: 0.5, w: 9 }],
  hamstrings: [{ seg: 'th', t0: 0.2, t1: 0.86, side: -0.5, w: 9 }],
  calves: [{ seg: 'sh', t0: 0.08, t1: 0.55, side: -0.45, w: 7.5 }],
}

function limbSeg(l: LimbOut, seg: Seg): [V, V] {
  return seg === 'ua' || seg === 'th' ? [l.root, l.mid] : [l.mid, l.end]
}

function LimbMuscles({ l, list, far, view, isArm }: { l: LimbOut; list: MuscleKey[]; far: boolean; view: 'side' | 'front'; isArm: boolean }) {
  const out: React.ReactNode[] = []
  list.forEach((m) => {
    for (const lm of LIMB_MUSCLES[m] ?? []) {
      if (isArm !== (lm.seg === 'ua' || lm.seg === 'fa')) continue
      const [a, b] = limbSeg(l, lm.seg)
      const d = sub(b, a)
      const length = Math.hypot(d[0], d[1])
      if (length < 2) continue
      const dn = norm(d)
      const anterior: V = [dn[1], -dn[0]]
      const off = view === 'front' ? 0 : lm.side * (lm.seg === 'th' ? 3.6 : lm.seg === 'sh' ? 2.6 : 2.4)
      const p0 = add(lerpV(a, b, lm.t0), mul(anterior, off))
      const p1 = add(lerpV(a, b, lm.t1), mul(anterior, off))
      out.push(
        <line key={`${m}-${lm.seg}`} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={far ? C.muscleFar : C.muscle} strokeWidth={view === 'front' ? lm.w * 1.1 : lm.w} strokeLinecap="round" />,
      )
    }
  })
  return <g>{out}</g>
}

function TorsoMuscles({ s, list }: { s: Skeleton; list: MuscleKey[] }) {
  const out: React.ReactNode[] = []
  const band = (key: string, t0: number, t1: number, off: number, w: number) => {
    const a = bezierAt(s, t0)
    const b = bezierAt(s, t1)
    const p0 = add(a.p, mul(a.n, off))
    const p1 = add(b.p, mul(b.n, off))
    out.push(<line key={key} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={C.muscle} strokeWidth={w} strokeLinecap="round" />)
  }
  const side = s.view === 'side'
  for (const m of list) {
    if (side) {
      if (m === 'chest') band('chest', 0.62, 0.84, 9.5, 9)
      if (m === 'upperChest') band('uchest', 0.72, 0.9, 9, 8)
      if (m === 'core') band('core', 0.14, 0.5, 7.5, 8)
      if (m === 'lats') band('lats', 0.42, 0.82, -6.5, 10)
      if (m === 'upperBack') band('ub', 0.7, 0.94, -8, 8)
      if (m === 'glutes') {
        const g = add(add(s.hip, mul(s.front, -8.5)), mul(s.dir, 1))
        out.push(<circle key="glutes" cx={g[0]} cy={g[1]} r={8.5} fill={C.muscle} />)
      }
    } else {
      if (m === 'chest' || m === 'upperChest') {
        band('chestL', m === 'chest' ? 0.66 : 0.74, 0.86, -8.5, 12)
        band('chestR', m === 'chest' ? 0.66 : 0.74, 0.86, 8.5, 12)
      }
      if (m === 'core') band('core', 0.12, 0.52, 0, 12)
      if (m === 'lats') {
        band('latL', 0.42, 0.8, -14, 6)
        band('latR', 0.42, 0.8, 14, 6)
      }
      if (m === 'upperBack') {
        out.push(<line key="trapL" x1={s.neck[0]} y1={s.neck[1] + 3} x2={s.shN[0] + 4} y2={s.shN[1]} stroke={C.muscle} strokeWidth={6} strokeLinecap="round" />)
        out.push(<line key="trapR" x1={s.neck[0]} y1={s.neck[1] + 3} x2={s.shF[0] - 4} y2={s.shF[1]} stroke={C.muscle} strokeWidth={6} strokeLinecap="round" />)
      }
      if (m === 'glutes') {
        out.push(<circle key="gl" cx={s.hipN[0]} cy={s.hipN[1] + 2} r={7} fill={C.muscle} />)
        out.push(<circle key="gr" cx={s.hipF[0]} cy={s.hipF[1] + 2} r={7} fill={C.muscle} />)
      }
    }
    if (m === 'neck') {
      const top = add(s.neck, mul(s.headDir, SEG.NECK + 1))
      out.push(<line key="neck" x1={s.neck[0]} y1={s.neck[1]} x2={top[0]} y2={top[1]} stroke={C.muscle} strokeWidth={7} strokeLinecap="round" />)
    }
  }
  return <g>{out}</g>
}

// ---------- Equipment ----------

function benchLegs(x1: number, x2: number, top: number) {
  return (
    <g>
      <line x1={x1 + 10} y1={top + 8} x2={x1 + 10} y2={GROUND} stroke={C.frame} strokeWidth={4} />
      <line x1={x2 - 10} y1={top + 8} x2={x2 - 10} y2={GROUND} stroke={C.frame} strokeWidth={4} />
      <line x1={x1 + 2} y1={GROUND - 1.5} x2={x1 + 18} y2={GROUND - 1.5} stroke={C.frame} strokeWidth={3} strokeLinecap="round" />
      <line x1={x2 - 18} y1={GROUND - 1.5} x2={x2 - 2} y2={GROUND - 1.5} stroke={C.frame} strokeWidth={3} strokeLinecap="round" />
    </g>
  )
}

export function EquipBack({ e }: { e: Equip }) {
  switch (e.k) {
    case 'bench': {
      const top = e.top ?? BENCH_TOP
      return (
        <g>
          {benchLegs(e.x1, e.x2, top)}
          <rect x={e.x1} y={top} width={e.x2 - e.x1} height={9} rx={4} fill={C.pad} />
        </g>
      )
    }
    case 'incline': {
      const d = norm(sub(e.to, e.from))
      let n: V = [-d[1], d[0]]
      if (n[1] < 0) n = mul(n, -1)
      const poly = [e.from, e.to, add(e.to, mul(n, 9)), add(e.from, mul(n, 9))]
      const mid = lerpV(e.from, e.to, 0.55)
      const low = lerpV(e.from, e.to, 0.05)
      return (
        <g>
          <line x1={mid[0] + n[0] * 9} y1={mid[1] + n[1] * 9} x2={mid[0] + 6} y2={GROUND} stroke={C.frame} strokeWidth={4} />
          {!e.seat && <line x1={low[0] + n[0] * 9} y1={low[1] + n[1] * 9} x2={low[0]} y2={GROUND} stroke={C.frame} strokeWidth={4} />}
          {!e.seat && <line x1={low[0] - 8} y1={GROUND - 1.5} x2={mid[0] + 14} y2={GROUND - 1.5} stroke={C.frame} strokeWidth={3} strokeLinecap="round" />}
          {e.seat && benchLegs(e.seat[0], e.seat[1], e.seat[2])}
          {e.seat && <rect x={e.seat[0]} y={e.seat[2]} width={e.seat[1] - e.seat[0]} height={9} rx={4} fill={C.pad} />}
          <polygon points={pts(poly)} fill={C.pad} stroke={C.pad} strokeWidth={3} strokeLinejoin="round" />
        </g>
      )
    }
    case 'box':
      return <rect x={e.x1} y={e.top} width={e.x2 - e.x1} height={GROUND - e.top} rx={3} fill={C.frame} fillOpacity={0.55} />
    case 'bar':
      return (
        <g>
          <line x1={e.x + 34} y1={Math.max(0, e.y - 14)} x2={e.x + 34} y2={GROUND} stroke={C.frame} strokeWidth={5} />
          <line x1={e.x} y1={e.y} x2={e.x + 34} y2={e.y} stroke={C.frame} strokeWidth={3} />
          <circle cx={e.x} cy={e.y} r={3.8} fill={C.metal} />
        </g>
      )
    case 'barFront':
      return (
        <g>
          <line x1={e.x1} y1={Math.max(0, e.y - 8)} x2={e.x1} y2={GROUND} stroke={C.frame} strokeWidth={5} />
          <line x1={e.x2} y1={Math.max(0, e.y - 8)} x2={e.x2} y2={GROUND} stroke={C.frame} strokeWidth={5} />
          <line x1={e.x1} y1={e.y} x2={e.x2} y2={e.y} stroke={C.metal} strokeWidth={4.5} strokeLinecap="round" />
        </g>
      )
    case 'pulldown': {
      const [sx1, sx2, stop] = e.seat
      return (
        <g>
          <rect x={172} y={4} width={14} height={GROUND - 4} rx={2} fill={C.frame} />
          <line x1={179} y1={8} x2={e.pulley[0]} y2={e.pulley[1]} stroke={C.frame} strokeWidth={5} />
          <circle cx={e.pulley[0]} cy={e.pulley[1]} r={5} fill={C.metal} />
          <line x1={(sx1 + sx2) / 2} y1={stop + 8} x2={(sx1 + sx2) / 2} y2={GROUND} stroke={C.frame} strokeWidth={5} />
          <line x1={sx1} y1={GROUND - 1.5} x2={186} y2={GROUND - 1.5} stroke={C.frame} strokeWidth={3} />
          <line x1={e.pad[0]} y1={e.pad[1]} x2={179} y2={e.pad[1] + 14} stroke={C.frame} strokeWidth={4} />
          <rect x={sx1} y={stop} width={sx2 - sx1} height={10} rx={4} fill={C.pad} />
        </g>
      )
    }
    case 'wall':
      return <rect x={e.x} y={0} width={e.w ?? 14} height={GROUND} fill={C.wall} />
    case 'wallBack':
      return <rect x={e.x1} y={8} width={e.x2 - e.x1} height={GROUND - 8} rx={4} fill={C.wall} />
    case 'door':
      return <rect x={e.x - 8} y={24} width={9} height={GROUND - 24} rx={2} fill={C.frame} fillOpacity={0.8} />
    case 'mat':
      return <rect x={e.x1} y={e.y1} width={e.x2 - e.x1} height={e.y2 - e.y1} rx={8} fill={C.wall} />
    case 'seatFront':
      return (
        <g>
          <rect x={e.x1 + 10} y={e.top + 8} width={e.x2 - e.x1 - 20} height={GROUND - e.top - 8} fill={C.frame} fillOpacity={0.7} />
          <rect x={e.x1} y={e.top} width={e.x2 - e.x1} height={10} rx={4} fill={C.pad} />
        </g>
      )
    case 'padFront':
      return (
        <g>
          <line x1={(e.x1 + e.x2) / 2} y1={e.y2} x2={(e.x1 + e.x2) / 2} y2={GROUND} stroke={C.frame} strokeWidth={5} />
          <rect x={e.x1} y={e.y1} width={e.x2 - e.x1} height={e.y2 - e.y1} rx={6} fill={C.pad} />
        </g>
      )
  }
}

export function EquipFront({ e, s }: { e: Equip; s: Skeleton }) {
  if (e.k === 'pulldown') {
    return <rect x={e.pad[0] - 11} y={e.pad[1] - 5} width={24} height={10} rx={5} fill={C.pad} />
  }
  if (e.k === 'door' && s) return null
  return null
}

// ---------- The figure ----------

export function FigureSVG({
  s,
  muscles,
  props,
}: {
  s: Skeleton
  muscles: MuscleKey[]
  props?: Props
}) {
  const torso = torsoOutline(s)
  const pelvisC = s.view === 'side' ? add(s.hip, mul(s.front, -1.5)) : s.hip
  const dbN = props?.db?.N
  const dbF = props?.db?.F
  const towel = props?.towel ? (
    <path
      d={`M ${s.armN.tip[0]} ${s.armN.tip[1]} Q ${(s.armN.tip[0] + s.armF.tip[0]) / 2} ${(s.armN.tip[1] + s.armF.tip[1]) / 2 + 3} ${s.armF.tip[0]} ${s.armF.tip[1]}`}
      stroke={C.towel}
      strokeWidth={9}
      fill="none"
      strokeLinecap="round"
    />
  ) : null
  const goblet = props?.goblet ? <Dumbbell at={lerpV(s.armN.tip, s.armF.tip, 0.5)} axis={s.dir} style="vert" /> : null
  const latBar = props?.latBar ? (
    <g>
      <line x1={props.latBar[0]} y1={props.latBar[1]} x2={s.armN.tip[0]} y2={s.armN.tip[1]} stroke={C.frame} strokeWidth={1.6} />
      <line x1={s.armN.tip[0] - 9} y1={s.armN.tip[1] + 3} x2={s.armN.tip[0] + 9} y2={s.armN.tip[1] + 3} stroke={C.metal} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  ) : null

  const torsoEl = (
    <g>
      <circle cx={pelvisC[0]} cy={pelvisC[1]} r={s.view === 'side' ? 13 : 15} fill={C.shorts} />
      <polygon points={pts(torso)} fill={C.shirt} stroke={C.shirt} strokeWidth={3} strokeLinejoin="round" />
      <polygon points={pts(torso)} fill="url(#torsoShade)" />
      <TorsoMuscles s={s} list={muscles} />
    </g>
  )

  if (s.view === 'front') {
    return (
      <g>
        <Leg l={s.legN} far={false} view="front" />
        <Leg l={s.legF} far={false} view="front" />
        <LimbMuscles l={s.legN} list={muscles} far={false} view="front" isArm={false} />
        <LimbMuscles l={s.legF} list={muscles} far={false} view="front" isArm={false} />
        {torsoEl}
        <Head s={s} color={C.skin} neckMuscle={muscles.includes('neck')} />
        {latBar}
        <g>
          <Arm l={s.armN} far={false} db={dbN} />
          <LimbMuscles l={s.armN} list={muscles} far={false} view="front" isArm />
        </g>
        <g>
          <Arm l={s.armF} far={false} db={dbF} />
          <LimbMuscles l={s.armF} list={muscles} far={false} view="front" isArm />
        </g>
        {towel}
        {goblet}
      </g>
    )
  }

  return (
    <g>
      <g>
        <Arm l={s.armF} far db={dbF} />
        <LimbMuscles l={s.armF} list={muscles} far view="side" isArm />
      </g>
      <g>
        <Leg l={s.legF} far view="side" />
        <LimbMuscles l={s.legF} list={muscles} far view="side" isArm={false} />
      </g>
      {torsoEl}
      <g>
        <Leg l={s.legN} far={false} view="side" />
        <LimbMuscles l={s.legN} list={muscles} far={false} view="side" isArm={false} />
      </g>
      <Head s={s} color={C.skin} neckMuscle={muscles.includes('neck')} />
      {latBar}
      {goblet}
      {towel}
      <g>
        <Arm l={s.armN} far={false} db={dbN} />
        <LimbMuscles l={s.armN} list={muscles} far={false} view="side" isArm />
      </g>
    </g>
  )
}
