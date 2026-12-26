// A reusable human rig. Poses are defined by joint angles (forward kinematics) or by
// hand/foot targets (two-bone inverse kinematics), so limb lengths never change and
// hands and feet stay exactly on the equipment.
//
// Angle convention (degrees): 0 = pointing down, 90 = pointing right (+x, the way the
// figure faces in side view), 180 = up, -90 = left. SVG y grows downwards.

export type V = [number, number]

export const SEG = {
  UA: 30, // upper arm
  FA: 26, // forearm to wrist
  GRIP: 5, // wrist to grip centre
  HAND: 10,
  THIGH: 42,
  SHIN: 40,
  TORSO: 52, // hip joint to base of neck
  NECK: 7,
  HEAD: 11.5,
  SH_DROP: 5, // shoulder joint below neck base
  SH_W: 19, // half shoulder width (front view)
  HIP_W: 10, // half hip width (front view)
  FOOT: 15,
  HEEL: 4,
}

export const GROUND = 228
export const ANKLE_Y = GROUND - 6
/** Far-side limbs are drawn slightly up and back to suggest depth in side view. */
export const DEPTH: V = [-3, -2]

export const rad = (d: number) => (d * Math.PI) / 180
export const deg = (r: number) => (r * 180) / Math.PI
export const dirv = (a: number): V => [Math.sin(rad(a)), Math.cos(rad(a))]
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]]
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k]
export const len = (a: V) => Math.hypot(a[0], a[1])
export const norm = (a: V): V => {
  const l = len(a)
  return l < 1e-9 ? [0, 1] : [a[0] / l, a[1] / l]
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
/** Angle of a vector in the rig convention. */
export const angleOf = (v: V) => deg(Math.atan2(v[0], v[1]))
/** Rotate a vector by +deg in the rig convention (towards +x from down). */
export const rotD = (v: V, a: number): V => {
  const c = Math.cos(rad(a))
  const s = Math.sin(rad(a))
  return [v[0] * c + v[1] * s, v[1] * c - v[0] * s]
}

/** Forward kinematics limb: absolute segment angles, with optional foreshortening. */
export interface FKLimb {
  a: number
  b: number
  /** Scale for the upper segment (negative flips it, used for arms pointing at the camera). */
  su?: number
  /** Scale for the lower segment. */
  sf?: number
}
/** Inverse kinematics limb: the end (grip or ankle) goes to t. bend picks the elbow/knee side. */
export interface IKLimb {
  t: V
  bend: 1 | -1
}
export type Limb = FKLimb | IKLimb
export const isIK = (l: Limb): l is IKLimb => 't' in l

export interface Pose {
  hip: V
  /** Torso angle: direction from hip to neck. 180 = upright. */
  torso: number
  /** Torso length scale, for bending towards the camera in front view. */
  torsoS?: number
  /** Spine curve: + rounds the back, - arches it. */
  spine?: number
  /** Head tilt relative to the torso. */
  head?: number
  /** Move the head forwards (+) or backwards (-) along the facing direction. */
  headX?: number
  /** Shoulders up (+) towards the ears or down (-). */
  shrug?: number
  armN: Limb
  armF?: Limb
  legN: Limb
  legF?: Limb
  /** Hand angle relative to the forearm. */
  handN?: number
  handF?: number
  /** Foot angle relative to the shin (default 90 = flat when the shin is vertical). */
  footN?: number
  footF?: number
  /** Absolute foot angles (override the relative ones). 90 = flat, pointing forward. */
  footAN?: number
  footAF?: number
  /** Keep feet flat on the floor regardless of the shin angle (true = both). */
  flatFeet?: boolean | 'N' | 'F'
}

export interface LimbOut {
  root: V
  mid: V
  end: V // wrist or ankle
  tip: V // grip centre or toe
  tipDir: V
  /** How far the end is from its IK target (0 when reached). */
  miss: number
  upperScale: number
  lowerScale: number
}

export interface Skeleton {
  view: 'side' | 'front'
  hip: V
  neck: V
  ctrl: V // spine curve control point
  dir: V // torso direction (hip -> neck)
  front: V // facing direction (side) or lateral direction (front)
  head: V
  headDir: V
  shN: V
  shF: V
  hipN: V
  hipF: V
  armN: LimbOut
  armF: LimbOut
  legN: LimbOut
  legF: LimbOut
  torsoLen: number
}

export function ik(root: V, target: V, l1: number, l2: number, bend: 1 | -1): { mid: V; end: V; miss: number } {
  const d = sub(target, root)
  const dist = len(d)
  const maxR = l1 + l2 - 0.001
  const minR = Math.abs(l1 - l2) + 0.001
  const dc = Math.min(maxR, Math.max(minR, dist))
  const u = dist > 1e-6 ? mul(d, 1 / dist) : ([0, 1] as V)
  const cosA = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc)
  const A = Math.acos(Math.max(-1, Math.min(1, cosA))) * bend
  // Screen-clockwise rotation for positive bend.
  const r: V = [u[0] * Math.cos(A) - u[1] * Math.sin(A), u[0] * Math.sin(A) + u[1] * Math.cos(A)]
  const mid = add(root, mul(r, l1))
  const end = add(root, mul(u, dc))
  return { mid, end, miss: Math.abs(dist - dc) }
}

function solveArm(root: V, spec: Limb, handRel: number): LimbOut {
  if (isIK(spec)) {
    const { mid, end, miss } = ik(root, spec.t, SEG.UA, SEG.FA + SEG.GRIP, spec.bend)
    const fdir = norm(sub(end, mid))
    const wrist = sub(end, mul(fdir, SEG.GRIP))
    const hdir = rotD(fdir, handRel)
    const tip = add(wrist, mul(hdir, SEG.GRIP))
    return { root, mid, end: wrist, tip, tipDir: hdir, miss, upperScale: 1, lowerScale: 1 }
  }
  const su = spec.su ?? 1
  const sf = spec.sf ?? 1
  const mid = add(root, mul(dirv(spec.a), SEG.UA * su))
  const wrist = add(mid, mul(dirv(spec.b), SEG.FA * sf))
  const hdir = rotD(dirv(spec.b), handRel)
  const tip = add(wrist, mul(hdir, SEG.GRIP * Math.max(0.35, Math.abs(sf))))
  return { root, mid, end: wrist, tip, tipDir: hdir, miss: 0, upperScale: su, lowerScale: sf }
}

function solveLeg(root: V, spec: Limb, footRel: number | undefined, flat: boolean, view: 'side' | 'front', footAbs?: number): LimbOut {
  let mid: V, end: V, miss = 0, su = 1, sf = 1
  if (isIK(spec)) {
    const r = ik(root, spec.t, SEG.THIGH, SEG.SHIN, spec.bend)
    mid = r.mid
    end = r.end
    miss = r.miss
  } else {
    su = spec.su ?? 1
    sf = spec.sf ?? 1
    mid = add(root, mul(dirv(spec.a), SEG.THIGH * su))
    end = add(mid, mul(dirv(spec.b), SEG.SHIN * sf))
  }
  const shin = norm(sub(end, mid))
  let fdir: V
  if (view === 'front') fdir = [0, 1]
  else if (footAbs !== undefined) fdir = dirv(footAbs)
  else if (flat) fdir = [1, 0]
  else fdir = rotD(shin, footRel ?? 90)
  const tip = add(end, mul(fdir, SEG.FOOT))
  return { root, mid, end, tip, tipDir: fdir, miss, upperScale: su, lowerScale: sf }
}

/** Mirror a limb about a vertical line x = cx (front view). */
export function mirrorLimb(l: Limb, cx: number): Limb {
  if (isIK(l)) return { t: [2 * cx - l.t[0], l.t[1]], bend: (-l.bend) as 1 | -1 }
  return { a: -l.a, b: -l.b, su: l.su, sf: l.sf }
}

export function solve(p: Pose, view: 'side' | 'front'): Skeleton {
  const ts = p.torsoS ?? 1
  const torsoLen = SEG.TORSO * ts
  const dir = dirv(p.torso)
  const front: V = [-dir[1], dir[0]]
  const neck = add(p.hip, mul(dir, torsoLen))
  const mid = lerpV(p.hip, neck, 0.5)
  const ctrl = add(mid, mul(front, -(p.spine ?? 0) * 12))
  const headDir = dirv(p.torso + (p.head ?? 0))
  const head = add(add(neck, mul(headDir, (SEG.NECK + SEG.HEAD) * (view === 'front' ? (ts < 0.7 ? ts * 0.8 : Math.max(ts, 0.75)) : 1))), mul(front, view === 'side' ? p.headX ?? 0 : 0))
  // Shoulder point sits a little below the neck base, and moves with a shrug.
  const shBase = add(neck, mul(dir, -(SEG.SH_DROP - (p.shrug ?? 0)) * (view === 'front' ? 1 : 1)))
  const shoulderBack = view === 'side' ? mul(front, -1.5) : ([0, 0] as V)
  let shN: V, shF: V, hipN: V, hipF: V
  if (view === 'side') {
    shN = add(shBase, shoulderBack)
    shF = add(shN, DEPTH)
    hipN = p.hip
    hipF = add(p.hip, DEPTH)
  } else {
    // In front view "front" is the lateral axis pointing to screen-right.
    shN = add(shBase, mul(front, -SEG.SH_W))
    shF = add(shBase, mul(front, SEG.SH_W))
    hipN = add(p.hip, mul(front, -SEG.HIP_W))
    hipF = add(p.hip, mul(front, SEG.HIP_W))
  }

  const cx = p.hip[0]
  const armFSpec = p.armF ?? (view === 'front' ? mirrorLimb(p.armN, cx) : shiftLimb(p.armN))
  const legFSpec = p.legF ?? (view === 'front' ? mirrorLimb(p.legN, cx) : shiftLimb(p.legN))
  const armFUse = view === 'side' && p.armF && isIK(p.armF) ? shiftLimb(p.armF) : armFSpec
  const legFUse = view === 'side' && p.legF && isIK(p.legF) ? shiftLimb(p.legF) : legFSpec

  return {
    view,
    hip: p.hip,
    neck,
    ctrl,
    dir,
    front,
    head,
    headDir,
    shN,
    shF,
    hipN,
    hipF,
    armN: solveArm(shN, p.armN, p.handN ?? 0),
    armF: solveArm(shF, armFUse, p.handF ?? (view === 'front' ? -(p.handN ?? 0) : p.handN ?? 0)),
    legN: solveLeg(hipN, p.legN, p.footN, p.flatFeet === true || p.flatFeet === 'N', view, p.footAN),
    legF: solveLeg(hipF, legFUse, p.footF ?? p.footN, p.flatFeet === true || p.flatFeet === 'F', view, p.footAF),
    torsoLen,
  }
}

/** Far-side copy of an IK limb is shifted by the depth offset so it lines up in perspective. */
function shiftLimb(l: Limb): Limb {
  return isIK(l) ? { t: add(l.t, DEPTH), bend: l.bend } : l
}

const lerpLimb = (a: Limb, b: Limb, t: number): Limb => {
  if (isIK(a) && isIK(b)) return { t: lerpV(a.t, b.t, t), bend: t < 0.5 ? a.bend : b.bend }
  if (!isIK(a) && !isIK(b))
    return { a: lerp(a.a, b.a, t), b: lerp(a.b, b.b, t), su: lerp(a.su ?? 1, b.su ?? 1, t), sf: lerp(a.sf ?? 1, b.sf ?? 1, t) }
  return t < 0.5 ? a : b
}

const optLerp = (a: number | undefined, b: number | undefined, t: number, d = 0) => lerp(a ?? d, b ?? d, t)

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: lerpV(a.hip, b.hip, t),
    torso: lerp(a.torso, b.torso, t),
    torsoS: optLerp(a.torsoS, b.torsoS, t, 1),
    spine: optLerp(a.spine, b.spine, t),
    head: optLerp(a.head, b.head, t),
    headX: optLerp(a.headX, b.headX, t),
    shrug: optLerp(a.shrug, b.shrug, t),
    armN: lerpLimb(a.armN, b.armN, t),
    armF: a.armF && b.armF ? lerpLimb(a.armF, b.armF, t) : undefined,
    legN: lerpLimb(a.legN, b.legN, t),
    legF: a.legF && b.legF ? lerpLimb(a.legF, b.legF, t) : undefined,
    handN: optLerp(a.handN, b.handN, t),
    handF: a.handF !== undefined || b.handF !== undefined ? optLerp(a.handF ?? a.handN, b.handF ?? b.handN, t) : undefined,
    footN: a.footN !== undefined || b.footN !== undefined ? optLerp(a.footN, b.footN, t, 90) : undefined,
    footF: a.footF !== undefined || b.footF !== undefined ? optLerp(a.footF ?? a.footN, b.footF ?? b.footN, t, 90) : undefined,
    flatFeet: t < 0.5 ? a.flatFeet : b.flatFeet,
    footAN: a.footAN !== undefined && b.footAN !== undefined ? lerp(a.footAN, b.footAN, t) : undefined,
    footAF: a.footAF !== undefined && b.footAF !== undefined ? lerp(a.footAF, b.footAF, t) : undefined,
  }
}

/** Torso angle from a hip point to a neck point. */
export function torsoAngle(hip: V, neck: V): number {
  return angleOf(sub(neck, hip))
}

/** Where the neck ends up for a hip, torso angle and scale. */
export function neckOf(hip: V, torso: number, ts = 1): V {
  return add(hip, mul(dirv(torso), SEG.TORSO * ts))
}

/** Side-view shoulder point for a pose (used to place IK targets relative to the body). */
export function shoulderOf(p: Pose): V {
  return solve(p, 'side').shN
}

/** Heel and toe centre points of the drawn shoe, and its thickness. */
export function footPoints(l: LimbOut, view: 'side' | 'front'): { heel: V; toe: V; w: number } {
  if (view === 'front') return { heel: add(l.end, [0, 0.5]), toe: add(l.end, [0, 1.5]), w: 10 }
  const sole = rotD(l.tipDir, -90)
  return {
    heel: add(add(l.end, mul(l.tipDir, -SEG.HEEL)), mul(sole, 2.4)),
    toe: add(add(l.end, mul(l.tipDir, SEG.FOOT - 2)), mul(sole, 2.4)),
    w: 8.5,
  }
}
