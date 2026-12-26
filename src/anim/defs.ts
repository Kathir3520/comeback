import { BENCH_TOP, type Equip, type Props } from './Figure'
import {
  ANKLE_Y, GROUND, SEG, add, angleOf, dirv, lerpPose, mul, solve, sub, type FKLimb, type Limb, type Pose, type V,
} from './rig'

export interface AnimDef {
  id: string
  view: 'side' | 'front'
  /** viewBox: x, y, width, height */
  box: [number, number, number, number]
  keys: Pose[]
  /** Time to move from key i to key i+1 (the last wraps to the first). */
  durs: number[]
  /** Pause at each key. */
  holds: number[]
  /** A still hold with light breathing. */
  hold?: boolean
  equip: Equip[]
  props?: Props
  ground?: boolean
  label?: string
}

// ---------- tempo helpers ----------

/** Start -> end is the 2-second lowering, pause, then a 1-second lift back. */
const lowerFirst = (start: Pose, end: Pose, down = 2, up = 1) => ({ keys: [start, end], durs: [down, up], holds: [0.6, 0.5] })
/** Start -> end is the 1-second lift, pause, then a 2-second lowering back. */
const liftFirst = (start: Pose, end: Pose, up = 1, down = 2) => ({ keys: [start, end], durs: [up, down], holds: [0.6, 0.5] })
const still = (p: Pose) => ({ keys: [p], durs: [1], holds: [0], hold: true })

// ---------- pose helpers ----------

const hang: FKLimb = { a: 3, b: 3 }
const straightDown: FKLimb = { a: 0, b: 0 }
const plant = (x: number, y = ANKLE_Y): Limb => ({ t: [x, y], bend: -1 })
const grip = (t: V): Limb => ({ t, bend: 1 })

function stand(x = 118, extra: Partial<Pose> = {}): Pose {
  return { hip: [x, 140], torso: 180, armN: hang, legN: straightDown, flatFeet: true, ...extra }
}

/** Torso angle so the torso joins hip and a neck point. */
const torsoTo = (hip: V, neck: V) => angleOf(sub(neck, hip))

/** Hip position at torso length from a fixed neck, given a hip height. */
function hipFromNeck(neck: V, hipY: number, dirX: 1 | -1): V {
  const dy = hipY - neck[1]
  const dx = Math.sqrt(Math.max(0, SEG.TORSO * SEG.TORSO - dy * dy))
  return [neck[0] + dirX * dx, hipY]
}

/** Point in front of the chest, for a goblet hold. */
function chestPoint(p: Pose, out = 17, down = 15): V {
  const s = solve(p, 'side')
  return add(add(s.neck, mul(s.dir, -down)), mul(s.front, out))
}

function withGoblet(p: Pose): Pose {
  const c = chestPoint(p)
  return { ...p, armN: grip(c), armF: grip(add(c, [3, 2])) }
}

/**
 * Body held straight from a pivot (toes or knees), leaning up towards the hands.
 * Finds the lean angle where the shoulder is r away from the hands.
 */
function straightBody(pivot: V, pivotKind: 'ankle' | 'knee', hand: V, r: number, extra: Partial<Pose> = {}): Pose {
  const build = (phi: number): Pose => {
    const u: V = [Math.cos((phi * Math.PI) / 180), -Math.sin((phi * Math.PI) / 180)]
    const legLen = pivotKind === 'ankle' ? SEG.THIGH + SEG.SHIN : SEG.THIGH
    const hip = add(pivot, mul(u, legLen))
    const torso = 90 + phi
    const legA = phi - 90
    const leg: Limb = pivotKind === 'ankle' ? { a: legA, b: legA } : { a: legA, b: -90 }
    return {
      hip,
      torso,
      armN: grip(hand),
      legN: leg,
      footN: pivotKind === 'ankle' ? 90 : 0,
      ...extra,
    }
  }
  // Lean down from upright until the shoulder is within r of the hands.
  const distAt = (phi: number) => {
    const sh = solve(build(phi), 'side').shN
    return Math.hypot(sh[0] - hand[0], sh[1] - hand[1])
  }
  let best = 88
  let bestErr = Infinity
  for (let phi = 88; phi >= 0; phi -= 0.25) {
    const d = distAt(phi)
    const err = Math.abs(d - r)
    if (err < bestErr) {
      bestErr = err
      best = phi
    }
    if (d <= r) break
  }
  return build(best)
}

/** Plank: lean angle where the shoulder sits at a height (forearms on the floor). */
function plankBody(pivot: V, pivotKind: 'ankle' | 'knee', shoulderY: number): Pose {
  const legLen = pivotKind === 'ankle' ? SEG.THIGH + SEG.SHIN : SEG.THIGH
  const build = (phi: number): Pose => {
    const u: V = [Math.cos((phi * Math.PI) / 180), -Math.sin((phi * Math.PI) / 180)]
    const legA = phi - 90
    return {
      hip: add(pivot, mul(u, legLen)),
      torso: 90 + phi,
      armN: { a: 0, b: 90 },
      legN: pivotKind === 'ankle' ? { a: legA, b: legA } : { a: legA, b: -90 },
      footN: pivotKind === 'ankle' ? 90 : 0,
      handN: 0,
    }
  }
  let lo = 0
  let hi = 60
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (solve(build(mid), 'side').shN[1] > shoulderY) lo = mid
    else hi = mid
  }
  return build((lo + hi) / 2)
}

// Supine on a flat bench: head to the left, facing up.
const BENCH_HIP: V = [148, BENCH_TOP - 13]
const FLOOR_HIP: V = [148, GROUND - 14]

function supine(hip: V, feet: V, arms: Limb, extra: Partial<Pose> = {}): Pose {
  return { hip, torso: -90, armN: arms, legN: plant(feet[0], feet[1]), flatFeet: true, ...extra }
}

// Incline bench geometry shared by incline press and incline curl.
const INC_FROM: V = [130, 182]
const INC_TO: V = [66, 118]
const INC_HIP: V = [136, 166]
const INC_TORSO = torsoTo(INC_HIP, add(INC_HIP, sub(INC_TO, INC_FROM)))

// Pull-up bar (side view).
const BAR: V = [130, 16]

function walkKeys(extraArms: boolean, db: boolean): Pose[] {
  const sw = extraArms ? 18 : 5
  const base = { torso: 181, flatFeet: false as const }
  const armBack: FKLimb = { a: -sw, b: -sw + (db ? 0 : 10) }
  const armFwd: FKLimb = { a: sw, b: sw + (db ? 0 : 25) }
  const mid: FKLimb = { a: 0, b: db ? 0 : 8 }
  // Absolute foot angles: heel strike 100, flat 90, toe-off 62, swing 84.
  return [
    { ...base, hip: [120, 142], legN: plant(140, 219), legF: plant(100, 213), armN: armBack, armF: armFwd, footAN: 100, footAF: 62 },
    { ...base, hip: [120, 140], legN: plant(120, ANKLE_Y), legF: plant(124, 207), armN: mid, armF: mid, footAN: 90, footAF: 84 },
    { ...base, hip: [120, 142], legN: plant(100, 213), legF: plant(140, 219), armN: armFwd, armF: armBack, footAN: 62, footAF: 100 },
    { ...base, hip: [120, 140], legN: plant(124, 207), legF: plant(120, ANKLE_Y), armN: mid, armF: mid, footAN: 84, footAF: 90 },
  ]
}

// ---------- definitions ----------

const SIDE_STAND: [number, number, number, number] = [40, 40, 160, 196]
const FRONT_STAND: [number, number, number, number] = [50, 40, 140, 196]

function defs(): AnimDef[] {
  const list: AnimDef[] = []
  const add_ = (d: AnimDef) => list.push(d)

  // ----- warm-up / cool-down -----
  {
    const up: FKLimb = { a: 78, b: 4 }
    const k0: Pose = { ...stand(120), legN: up, legF: straightDown, armN: { a: -28, b: 55 }, armF: { a: 28, b: 105 }, flatFeet: 'F' }
    const k1: Pose = { ...stand(120), legN: straightDown, legF: straightDown, armN: { a: 0, b: 80 }, armF: { a: 0, b: 80 } }
    const k2: Pose = { ...stand(120), legN: straightDown, legF: up, armN: { a: 28, b: 105 }, armF: { a: -28, b: 55 }, flatFeet: 'N' }
    add_({ id: 'march', view: 'side', box: SIDE_STAND, keys: [k0, k1, k2, k1], durs: [0.32, 0.32, 0.32, 0.32], holds: [0.05, 0, 0.05, 0], equip: [] })
  }
  add_({ id: 'slow-walk', view: 'side', box: SIDE_STAND, keys: walkKeys(true, false), durs: [0.55, 0.55, 0.55, 0.55], holds: [0, 0, 0, 0], equip: [] })
  {
    const base: Pose = { hip: [120, 140], torso: 180, armN: { a: -80, b: -78 }, legN: { a: -4, b: -3 } }
    const ring: [number, number][] = [[-80, -76], [-88, -96], [-99, -102], [-92, -84]]
    add_({
      id: 'arm-circles', view: 'front', box: FRONT_STAND,
      keys: ring.map(([a, b]) => ({ ...base, armN: { a, b } })), durs: [0.22, 0.22, 0.22, 0.22], holds: [0, 0, 0, 0], equip: [],
    })
  }
  {
    const top: Pose = { hip: [110, 140], torso: 180, armN: { a: 82, b: 86 }, legN: plant(114), flatFeet: true }
    const bottom: Pose = { ...top, hip: [86, 181], torso: 142, armN: { a: 76, b: 82 } }
    add_({ id: 'bw-squat', view: 'side', box: SIDE_STAND, ...lowerFirst(top, bottom), equip: [] })
    add_({ id: 'bw-squat-slow', view: 'side', box: SIDE_STAND, ...lowerFirst(top, bottom, 3, 1), equip: [] })
    const boxBottom: Pose = { ...top, hip: [86, 172], torso: 146, armN: { a: 76, b: 82 } }
    add_({ id: 'box-squat-bw', view: 'side', box: SIDE_STAND, ...lowerFirst(top, boxBottom), equip: [{ k: 'bench', x1: 40, x2: 94 }] })
    const seated: Pose = { ...top, hip: [86, 172], torso: 168, armN: { a: 70, b: 80 } }
    add_({ id: 'sit-to-stand', view: 'side', box: SIDE_STAND, ...liftFirst(seated, { ...top, armN: { a: 70, b: 80 } }), equip: [{ k: 'bench', x1: 40, x2: 94 }] })
    const gTop = withGoblet(top)
    const gBottom = withGoblet(bottom)
    add_({ id: 'goblet-squat', view: 'side', box: SIDE_STAND, ...lowerFirst(gTop, gBottom), equip: [], props: { goblet: true } })
    add_({ id: 'db-box-squat', view: 'side', box: SIDE_STAND, ...lowerFirst(gTop, withGoblet(boxBottom)), equip: [{ k: 'bench', x1: 40, x2: 94 }], props: { goblet: true } })
  }
  {
    const top: Pose = { hip: [110, 140], torso: 180, armN: { a: 4, b: 4 }, legN: plant(112), flatFeet: true }
    const bottom: Pose = { ...top, hip: [92, 146], torso: 112, armN: { a: 2, b: 2 } }
    add_({ id: 'hip-hinge', view: 'side', box: SIDE_STAND, ...lowerFirst(top, bottom), equip: [] })
    const rTop: Pose = { ...top, hip: [108, 140], armN: { a: 2, b: 2 } }
    const rBottom: Pose = { ...top, hip: [86, 147], torso: 106, armN: { a: 0, b: 0 } }
    add_({ id: 'rdl', view: 'side', box: SIDE_STAND, ...lowerFirst(rTop, rBottom), equip: [], props: { db: { N: 'end', F: 'end' } } })
  }
  {
    const p: Pose = { ...stand(118), legN: { a: -8, b: -166 }, legF: plant(118), footN: 80, flatFeet: 'F', armF: { a: 82, b: 86 } }
    const ankle = solve(p, 'side').legN.end
    add_({ id: 'quad-stretch', view: 'side', box: SIDE_STAND, ...still({ ...p, armN: grip(add(ankle, [1, 3])) }), equip: [] })
  }
  {
    const base: Pose = { hip: [100, 142], torso: 134, armN: hang, legN: plant(158, 189), legF: plant(100), flatFeet: 'F' }
    const knee = solve(base, 'side').legN.mid
    add_({
      id: 'hamstring-stretch', view: 'side', box: [40, 40, 170, 196],
      ...still({ ...base, armN: grip(add(knee, [-2, -4])) }), equip: [{ k: 'box', x1: 148, x2: 200, top: 196 }],
    })
  }
  {
    const hand: V = [76, 80]
    const k0: Pose = { hip: [110, 142], torso: 178, armN: { t: hand, bend: -1 }, legN: plant(126), legF: plant(100), flatFeet: true }
    const k1: Pose = { ...k0, hip: [116, 143], torso: 170 }
    add_({ id: 'doorway-stretch', view: 'side', box: [40, 20, 150, 216], keys: [k0, k1], durs: [2.4, 2.4], holds: [0.8, 1.6], equip: [{ k: 'door', x: 72 }] })
  }

  // ----- hanging and pull-up path -----
  {
    const p: Pose = { hip: [127.5, 123], torso: 180, armN: grip(BAR), legN: { a: 5, b: -3 }, footN: 72 }
    add_({ id: 'dead-hang', view: 'side', box: [50, 0, 160, 236], ...still(p), equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }, { k: 'box', x1: 108, x2: 158, top: 212 }] })
  }
  {
    const bottom: Pose = { hip: [124, 122], torso: 182, armN: grip(BAR), legN: plant(158, 150) }
    const top: Pose = { hip: [118, 79], torso: 190, armN: grip(BAR), legN: plant(158, 150) }
    const box: Equip = { k: 'box', x1: 142, x2: 206, top: 156 }
    add_({ id: 'foot-pullup', view: 'side', box: [50, -6, 170, 242], ...liftFirst(bottom, top), equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }, box] })
    const lb: Pose = { ...bottom, legN: plant(156, 150), legF: { a: 6, b: -12 }, footN: 125 }
    const lt: Pose = { ...top, legN: plant(156, 150), legF: { a: 8, b: -14 }, footN: 125 }
    add_({ id: 'light-help-pullup', view: 'side', box: [50, -6, 170, 242], ...liftFirst(lb, lt), equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }, box] })
    const hangLegs: FKLimb = { a: 10, b: -14 }
    const tTop: Pose = { ...top, legN: hangLegs, footN: 75 }
    const tBottom: Pose = { hip: [127.5, 123], torso: 180, armN: grip(BAR), legN: { a: 6, b: -6 }, footN: 75 }
    add_({
      id: 'slow-lowering', view: 'side', box: [50, -6, 170, 242], keys: [tTop, tBottom], durs: [4, 1.2], holds: [0.5, 0.6],
      equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }, { k: 'box', x1: 150, x2: 206, top: 156 }],
    })
    add_({ id: 'top-hold', view: 'side', box: [50, -6, 170, 242], ...still(tTop), equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }] })
    add_({ id: 'pullup-attempt', view: 'side', box: [50, -6, 170, 242], ...liftFirst(tBottom, tTop), equip: [{ k: 'bar', x: BAR[0], y: BAR[1] }] })
  }
  {
    const hand: V = [96, 16]
    const k0: Pose = { hip: [120, 128], torso: 180, shrug: 4, armN: { t: hand, bend: -1 }, legN: { a: -3, b: -2 } }
    const k1: Pose = { ...k0, hip: [120, 121], shrug: -3 }
    add_({ id: 'scap-pull', view: 'front', box: [60, 0, 120, 236], ...liftFirst(k0, k1), equip: [{ k: 'barFront', x1: 70, x2: 170, y: 16 }] })
  }

  // ----- standing upper body -----
  add_({ id: 'db-hold', view: 'side', box: SIDE_STAND, ...still(stand(118, { armN: { a: 2, b: 2 } })), equip: [], props: { db: { N: 'side', F: 'side' } } })
  add_({ id: 'farmers-walk', view: 'side', box: SIDE_STAND, keys: walkKeys(false, true), durs: [0.42, 0.42, 0.42, 0.42], holds: [0, 0, 0, 0], equip: [], props: { db: { N: 'side', F: 'side' } } })
  {
    const down = stand(118, { armN: { a: 3, b: 3 } })
    const up = stand(118, { armN: { a: -8, b: 152 } })
    add_({ id: 'db-curl', view: 'side', box: SIDE_STAND, ...liftFirst(down, up), equip: [], props: { db: { N: 'end', F: 'end' } } })
    add_({ id: 'hammer-curl', view: 'side', box: SIDE_STAND, ...liftFirst(down, { ...up, armN: { a: -8, b: 148 } }), equip: [], props: { db: { N: 'side', F: 'side' } } })
    const sDown: Pose = { hip: [96, 172], torso: 180, armN: { a: 3, b: 3 }, legN: plant(140), flatFeet: true }
    add_({ id: 'seated-curl', view: 'side', box: [36, 56, 150, 180], ...liftFirst(sDown, { ...sDown, armN: { a: -8, b: 152 } }), equip: [{ k: 'bench', x1: 40, x2: 128 }], props: { db: { N: 'end', F: 'end' } } })
  }
  {
    const top = stand(116, { armN: { a: 176, b: 178 } })
    const bottom = stand(116, { armN: { a: 170, b: 335 } })
    add_({ id: 'overhead-triceps', view: 'side', box: [40, 0, 160, 236], ...lowerFirst(top, bottom), equip: [], props: { db: { N: 'vert' } } })
  }
  {
    const legs: FKLimb = { a: -4, b: -3 }
    const down: Pose = { hip: [120, 140], torso: 180, armN: { a: -6, b: -6 }, legN: legs }
    const up: Pose = { ...down, armN: { a: -84, b: -76 } }
    add_({ id: 'lateral-raise', view: 'front', box: FRONT_STAND, ...liftFirst(down, up), equip: [], props: { db: { N: 'end', F: 'end' } } })
    const hip: FKLimb = { a: 32, b: -42 }
    add_({ id: 'one-arm-lateral-raise', view: 'front', box: FRONT_STAND, ...liftFirst({ ...down, armF: hip }, { ...up, armF: hip }), equip: [], props: { db: { N: 'end' } } })
    const pBottom: Pose = { ...down, armN: { a: -92, b: 180 } }
    const pTop: Pose = { ...down, armN: { a: -160, b: 190 } }
    add_({ id: 'standing-shoulder-press', view: 'front', box: [50, 0, 140, 236], ...liftFirst(pBottom, pTop), equip: [], props: { db: { N: 'side', F: 'side' } } })
    const seatLegs: FKLimb = { a: -12, b: -4, su: 0.28 }
    add_({
      id: 'seated-shoulder-press', view: 'front', box: [50, 20, 140, 216],
      ...liftFirst({ ...pBottom, hip: [120, 170], legN: seatLegs }, { ...pTop, hip: [120, 170], legN: seatLegs }),
      equip: [{ k: 'seatFront', x1: 92, x2: 148, top: 180 }], props: { db: { N: 'side', F: 'side' } },
    })
    // Bent-over rear raise, seen from the front.
    const bentLegs: FKLimb = { a: -6, b: 3, su: 0.94 }
    const rDown: Pose = { hip: [120, 143], torso: 180, torsoS: 0.55, armN: { a: -3, b: -3 }, legN: bentLegs, head: 0 }
    const rUp: Pose = { ...rDown, armN: { a: -82, b: -74 } }
    add_({ id: 'rear-raise', view: 'front', box: [40, 50, 160, 186], ...liftFirst(rDown, rUp), equip: [], props: { db: { N: 'end', F: 'end' } } })
    const iDown: Pose = { hip: [120, 141], torso: 180, torsoS: 0.78, armN: { a: -2, b: -2 }, legN: { a: -16, b: -6 } }
    const iUp: Pose = { ...iDown, armN: { a: -84, b: -76 } }
    add_({
      id: 'incline-rear-raise', view: 'front', box: [40, 40, 160, 196], ...liftFirst(iDown, iUp),
      equip: [{ k: 'padFront', x1: 102, x2: 138, y1: 84, y2: 160 }], props: { db: { N: 'end', F: 'end' } },
    })
    const xDown: Pose = { ...down, armN: { a: -5, b: -5 }, armF: { a: 5, b: 5 } }
    const xN: Pose = { ...xDown, armN: { a: -6, b: 148, sf: 0.75 } }
    const xF: Pose = { ...xDown, armF: { a: 6, b: -148, sf: 0.75 } }
    add_({ id: 'cross-hammer-curl', view: 'front', box: FRONT_STAND, keys: [xDown, xN, xDown, xF], durs: [1, 2, 1, 2], holds: [0.3, 0.4, 0.3, 0.4], equip: [], props: { db: { N: 'end', F: 'end' } } })
    // Towel grip work, from the front.
    const tArm: FKLimb = { a: -14, b: 138, sf: 0.58 }
    const t0: Pose = { ...down, armN: tArm, handN: 0 }
    add_({ id: 'towel-squeeze', view: 'front', box: FRONT_STAND, keys: [t0, { ...t0, handN: 14 }], durs: [0.5, 0.5], holds: [0.6, 1.4], equip: [], props: { towel: true } })
    add_({ id: 'towel-twist', view: 'front', box: FRONT_STAND, keys: [{ ...t0, handN: 30, handF: 30 }, { ...t0, handN: -30, handF: -30 }], durs: [0.9, 0.9], holds: [0.3, 0.3], equip: [], props: { towel: true } })
    // Wall slide, from the front with the wall behind.
    const w0: Pose = { ...down, armN: { a: -96, b: 180 } }
    const w1: Pose = { ...down, armN: { a: -150, b: 196 } }
    add_({ id: 'wall-slide', view: 'front', box: [50, 0, 140, 236], keys: [w0, w1], durs: [2, 2], holds: [0.8, 0.5], equip: [{ k: 'wallBack', x1: 58, x2: 182 }] })
  }
  {
    const base = stand(120, { armN: { a: 2, b: 2 } })
    add_({ id: 'chin-tuck', view: 'side', box: [64, 36, 112, 110], keys: [{ ...base, headX: 3 }, { ...base, headX: -4 }], durs: [1, 1], holds: [0.6, 2], equip: [] })
  }
  {
    const wall = 168
    const down: Pose = { hip: [116, 140], torso: 180, armN: grip([wall - 5, 100]), armF: { a: 3, b: 3 }, legN: { t: [116, ANKLE_Y], bend: -1 }, flatFeet: true }
    const ankleUp: V = [114, ANKLE_Y - 8]
    const up: Pose = { ...down, hip: [114, 132], legN: { t: ankleUp, bend: -1 }, footN: 58, flatFeet: false }
    add_({ id: 'calf-raise', view: 'side', box: SIDE_STAND, ...liftFirst(down, up), equip: [{ k: 'wall', x: wall }] })
  }
  {
    const sit: Pose = { hip: [92, 172], torso: 172, armN: { a: 22, b: 78 }, legN: plant(134), flatFeet: true }
    const up: Pose = { ...sit, legN: plant(131, ANKLE_Y - 8), footN: 58, flatFeet: false }
    add_({ id: 'seated-calf-raise', view: 'side', box: [36, 56, 150, 180], ...liftFirst(sit, up), equip: [{ k: 'bench', x1: 40, x2: 110 }] })
    const onKnee = (p: Pose): Pose => {
      const k = solve(p, 'side').legN.mid
      return { ...p, armN: grip(add(k, [-1, -10])) }
    }
    add_({ id: 'seated-db-calf-raise', view: 'side', box: [36, 56, 150, 180], ...liftFirst(onKnee(sit), onKnee(up)), equip: [{ k: 'bench', x1: 40, x2: 110 }], props: { db: { N: 'side', F: 'side' } } })
  }
  {
    // Wrist curls: seated, forearms resting on the thighs.
    const sit: Pose = { hip: [90, 172], torso: 142, armN: { a: 0, b: 90 }, legN: plant(146), flatFeet: true, head: 10 }
    const s = solve(sit, 'side')
    const knee = s.legN.mid
    const gripPt = add(knee, [7, -8])
    const base: Pose = { ...sit, armN: grip(gripPt) }
    add_({ id: 'wrist-curl', view: 'side', box: [40, 70, 140, 166], ...liftFirst({ ...base, handN: -55 }, { ...base, handN: 38 }), equip: [{ k: 'bench', x1: 40, x2: 108 }], props: { db: { N: 'end', F: 'end' } } })
    add_({ id: 'reverse-wrist-curl', view: 'side', box: [40, 70, 140, 166], ...liftFirst({ ...base, handN: -45 }, { ...base, handN: 30 }), equip: [{ k: 'bench', x1: 40, x2: 108 }], props: { db: { N: 'side', F: 'side' } } })
  }
  {
    const top: Pose = { hip: [118, 140], torso: 180, armN: hang, legN: plant(122), legF: plant(118), flatFeet: true }
    const bottom: Pose = { ...top, hip: [102, 180], legN: plant(64, 207), legF: plant(124), flatFeet: 'F', footN: 125 }
    add_({ id: 'reverse-lunge', view: 'side', box: [30, 40, 170, 196], ...lowerFirst(top, bottom), equip: [] })
  }
  {
    const low: Pose = { hip: [100, 140], torso: 172, armN: hang, legN: plant(140, 194), legF: plant(102), flatFeet: true }
    const high: Pose = { ...low, hip: [136, 113], torso: 180, legF: plant(126, 194), flatFeet: 'N', footF: 120 }
    add_({ id: 'low-step-up', view: 'side', box: [40, 10, 170, 226], ...liftFirst(low, high), equip: [{ k: 'box', x1: 126, x2: 190, top: 200 }] })
  }

  // ----- lying on a bench -----
  {
    const feet: V = [188, ANKLE_Y]
    const top = supine(BENCH_HIP, feet, { a: 180, b: 180 })
    const bottom = supine(BENCH_HIP, feet, { a: 180, b: 180, su: -0.5 })
    const bench: Equip = { k: 'bench', x1: 40, x2: 196 }
    add_({ id: 'flat-db-press', view: 'side', box: [30, 60, 190, 176], ...lowerFirst(top, bottom), equip: [bench], props: { db: { N: 'end', F: 'end' } } })
    add_({ id: 'lying-triceps', view: 'side', box: [30, 60, 190, 176], ...lowerFirst(supine(BENCH_HIP, feet, { a: 190, b: 190 }), supine(BENCH_HIP, feet, { a: 190, b: 266 })), equip: [bench], props: { db: { N: 'end', F: 'end' } } })
    add_({ id: 'db-pullover', view: 'side', box: [10, 60, 210, 176], ...lowerFirst(supine(BENCH_HIP, feet, { a: 180, b: 182 }), supine(BENCH_HIP, feet, { a: 258, b: 264 })), equip: [bench], props: { db: { N: 'vert' } } })
    const fFeet: V = [180, ANKLE_Y]
    add_({ id: 'floor-db-press', view: 'side', box: [30, 100, 190, 136], ...lowerFirst(supine(FLOOR_HIP, fFeet, { a: 180, b: 180 }), supine(FLOOR_HIP, fFeet, { a: 180, b: 180, su: -0.38 })), equip: [], props: { db: { N: 'end', F: 'end' } } })
    add_({ id: 'floor-pullover', view: 'side', box: [10, 100, 210, 136], ...lowerFirst(supine(FLOOR_HIP, fFeet, { a: 180, b: 182 }), supine(FLOOR_HIP, fFeet, { a: 266, b: 270 })), equip: [], props: { db: { N: 'vert' } } })
  }
  {
    const feet: V = [184, ANKLE_Y]
    const inc: Equip = { k: 'incline', from: INC_FROM, to: INC_TO, seat: [128, 178, 186] }
    const top: Pose = { hip: INC_HIP, torso: INC_TORSO, armN: { a: 180, b: 180 }, legN: plant(feet[0]), flatFeet: true }
    const bottom: Pose = { ...top, armN: { a: 180, b: 180, su: -0.5 } }
    add_({ id: 'incline-db-press', view: 'side', box: [40, 20, 170, 216], ...lowerFirst(top, bottom), equip: [inc], props: { db: { N: 'end', F: 'end' } } })
    const cDown: Pose = { ...top, armN: { a: -2, b: -2 } }
    const cUp: Pose = { ...top, armN: { a: -6, b: 140 } }
    add_({ id: 'incline-curl', view: 'side', box: [40, 50, 170, 186], ...liftFirst(cDown, cUp), equip: [inc], props: { db: { N: 'end', F: 'end' } } })
  }

  // ----- rows -----
  {
    const base: Pose = {
      hip: [112, 140], torso: 96, armN: { a: 2, b: 2 }, armF: grip([174, 179]),
      legN: plant(124, 221), legF: plant(72, 176), footF: 0, flatFeet: 'N',
    }
    add_({ id: 'one-arm-row', view: 'side', box: [40, 60, 180, 176], ...liftFirst(base, { ...base, armN: { a: -155, b: -5 } }), equip: [{ k: 'bench', x1: 60, x2: 210 }], props: { db: { N: 'end' } } })
  }
  {
    // Chest on a steep incline pad, standing behind it.
    const hip: V = [96, 146]
    const torso = 134
    const dir = dirv(torso)
    const fr: V = [-dir[1], dir[0]]
    const from = add(hip, mul(fr, 14))
    const to = add(from, mul(dir, 62))
    const base: Pose = { hip, torso, armN: { a: 0, b: 0 }, legN: plant(86), flatFeet: true, head: 8 }
    add_({
      id: 'chest-supported-row', view: 'side', box: [36, 40, 170, 196], ...liftFirst(base, { ...base, armN: { a: -150, b: -2 } }),
      equip: [{ k: 'incline', from: add(from, mul(dir, -6)), to }], props: { db: { N: 'end', F: 'end' } },
    })
  }
  {
    const base: Pose = { hip: [92, 142], torso: 122, armN: { a: 0, b: 0 }, legN: plant(110), flatFeet: true }
    add_({ id: 'two-db-row', view: 'side', box: SIDE_STAND, ...liftFirst(base, { ...base, armN: { a: -150, b: -4 } }), equip: [], props: { db: { N: 'end', F: 'end' } } })
  }
  {
    const pulley: V = [118, 12]
    const top: Pose = { hip: [104, 168], torso: 188, armN: grip([118, 66]), legN: plant(150), flatFeet: true }
    const bottom: Pose = { ...top, armN: grip([121, 114]) }
    const eq: Equip = { k: 'pulldown', pulley, seat: [78, 132, 178], pad: [148, 152] }
    add_({ id: 'lat-pulldown', view: 'side', box: [50, 0, 150, 236], ...liftFirst(top, bottom), equip: [eq], props: { latBar: pulley } })
    add_({ id: 'lat-pulldown-slow', view: 'side', box: [50, 0, 150, 236], ...liftFirst(top, bottom, 1, 3), equip: [eq], props: { latBar: pulley } })
  }

  // ----- push-up path -----
  {
    const wallX = 170
    const hand: V = [wallX - 5, 104]
    const top = straightBody([56, ANKLE_Y], 'ankle', hand, 58, { flatFeet: true })
    const bottom = straightBody([56, ANKLE_Y], 'ankle', hand, 31, { flatFeet: true })
    add_({ id: 'pushup-wall', view: 'side', box: [40, 40, 160, 196], ...lowerFirst(top, bottom), equip: [{ k: 'wall', x: wallX }] })
  }
  {
    const hand: V = [156, BENCH_TOP - 5]
    const pivot: V = [64, 211]
    add_({ id: 'pushup-high', view: 'side', box: [40, 70, 180, 166], ...lowerFirst(straightBody(pivot, 'ankle', hand, 59), straightBody(pivot, 'ankle', hand, 27)), equip: [{ k: 'bench', x1: 140, x2: 212 }] })
  }
  {
    const hand: V = [158, 195]
    const pivot: V = [48, 211]
    add_({ id: 'pushup-low', view: 'side', box: [30, 90, 190, 146], ...lowerFirst(straightBody(pivot, 'ankle', hand, 59), straightBody(pivot, 'ankle', hand, 27)), equip: [{ k: 'box', x1: 142, x2: 198, top: 200 }] })
  }
  {
    const hand: V = [136, GROUND - 5]
    const pivot: V = [62, 218]
    add_({ id: 'pushup-knee', view: 'side', box: [10, 110, 180, 126], ...lowerFirst(straightBody(pivot, 'knee', hand, 59), straightBody(pivot, 'knee', hand, 27)), equip: [] })
  }
  {
    const hand: V = [152, GROUND - 5]
    const pivot: V = [28, 212]
    add_({ id: 'pushup-floor', view: 'side', box: [10, 110, 190, 126], ...lowerFirst(straightBody(pivot, 'ankle', hand, 59), straightBody(pivot, 'ankle', hand, 28)), equip: [] })
  }

  // ----- core on the floor -----
  {
    add_({ id: 'plank', view: 'side', box: [20, 120, 180, 116], ...still(plankBody([40, 212], 'ankle', 192)), equip: [] })
    add_({ id: 'knee-plank', view: 'side', box: [10, 120, 180, 116], ...still(plankBody([70, 218], 'knee', 192)), equip: [] })
    // Wall plank: forearms on the wall.
    const wallX = 170
    const build = (phi: number): Pose => {
      const u: V = [Math.cos((phi * Math.PI) / 180), -Math.sin((phi * Math.PI) / 180)]
      return { hip: add([66, ANKLE_Y], mul(u, 82)), torso: 90 + phi, armN: { a: 90, b: 180 }, legN: { a: phi - 90, b: phi - 90 }, flatFeet: true }
    }
    let lo = 40
    let hi = 89
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2
      const s = solve(build(mid), 'side')
      if (s.armN.end[0] + 5 > wallX) lo = mid
      else hi = mid
    }
    add_({ id: 'wall-plank', view: 'side', box: [40, 40, 160, 196], ...still(build((lo + hi) / 2)), equip: [{ k: 'wall', x: wallX }] })
  }
  {
    const hip = FLOOR_HIP
    const table: FKLimb = { a: 180, b: 90 }
    const up: FKLimb = { a: 180, b: 180 }
    const k0: Pose = { hip, torso: -90, armN: up, armF: up, legN: table, legF: table, footN: 90 }
    const k1: Pose = { ...k0, armN: { a: 260, b: 260 }, legF: { a: 100, b: 100 } }
    const k2: Pose = { ...k0, armF: { a: 260, b: 260 }, legN: { a: 100, b: 100 } }
    add_({ id: 'dead-bug', view: 'side', box: [20, 100, 220, 136], keys: [k0, k1, k0, k2], durs: [2, 1, 2, 1], holds: [0.3, 0.4, 0.3, 0.4], equip: [] })
    const floorArms: FKLimb = { a: 90, b: 90 }
    const h0: Pose = { hip, torso: -90, armN: floorArms, legN: table, legF: table }
    const tap: FKLimb = { a: 140, b: 12 }
    add_({ id: 'heel-taps', view: 'side', box: [30, 100, 200, 136], keys: [h0, { ...h0, legN: tap }, h0, { ...h0, legF: tap }], durs: [1.4, 1, 1.4, 1], holds: [0.3, 0.3, 0.3, 0.3], equip: [] })
    // Reverse crunch: shoulders stay down, hips curl up.
    const neck: V = [96, hip[1]]
    const r0: Pose = { hip: [148, hip[1]], torso: -90, armN: floorArms, legN: { a: 150, b: 95 } }
    const rHip = hipFromNeck(neck, hip[1] - 11, 1)
    const r1: Pose = { hip: rHip, torso: torsoTo(rHip, neck), head: -90 - torsoTo(rHip, neck), armN: floorArms, legN: { a: 212, b: 122 } }
    add_({ id: 'reverse-crunch', view: 'side', box: [30, 100, 200, 136], ...liftFirst(r0, r1), equip: [] })
    // Glute bridges.
    const bNeck: V = [90, hip[1]]
    const b0: Pose = { hip: [142, hip[1]], torso: -90, armN: floorArms, legN: plant(176), flatFeet: true }
    const bHip = hipFromNeck(bNeck, hip[1] - 30, 1)
    const b1: Pose = { ...b0, hip: bHip, torso: torsoTo(bHip, bNeck), head: -90 - torsoTo(bHip, bNeck) }
    add_({ id: 'glute-bridge', view: 'side', box: [30, 100, 190, 136], ...liftFirst(b0, b1), equip: [] })
    const onHips = (p: Pose): Pose => {
      const s = solve(p, 'side')
      const at = add(s.hip, mul(s.front, 15))
      return { ...p, armN: grip(add(at, [-2, 0])) }
    }
    add_({ id: 'weighted-glute-bridge', view: 'side', box: [30, 100, 190, 136], ...liftFirst(onHips(b0), onHips(b1)), equip: [], props: { db: { N: 'side' } } })
  }

  // ----- posture on the floor -----
  {
    const knee: V = [84, 219]
    const hipP: V = [84, 177]
    const handPt: V = [140, GROUND - 5]
    const base: Pose = { hip: hipP, torso: 104, armN: grip(handPt), legN: { a: 0, b: -90 }, footN: 0 }
    void knee
    add_({
      id: 'cat-cow', view: 'side', box: [20, 110, 180, 126],
      keys: [{ ...base, spine: 1, head: -32 }, { ...base, spine: -0.8, head: 26 }], durs: [2, 2], holds: [0.6, 0.6], equip: [],
    })
  }
  {
    // Open book, seen from above: lying on the side, knees bent, arms forward.
    const hip: V = [140, 150]
    const fwd: FKLimb = { a: 180, b: 180 }
    const base: Pose = { hip, torso: -90, armN: fwd, armF: fwd, legN: { a: 180, b: 90 }, footN: 90 }
    const m1: Pose = { ...base, armN: { a: 180, b: 180, su: 0.06, sf: 0.06 } }
    const m2: Pose = { ...base, armN: { a: 0, b: 0, su: 0.06, sf: 0.06 } }
    const open: Pose = { ...base, armN: { a: 0, b: 0 }, head: -25 }
    add_({
      id: 'open-book', view: 'side', box: [30, 40, 180, 196], label: 'Seen from above',
      keys: [base, m1, m2, open, m2, m1], durs: [1, 0.05, 1, 1, 0.05, 1], holds: [0.5, 0, 0, 1.5, 0, 0],
      equip: [{ k: 'mat', x1: 36, x2: 204, y1: 60, y2: 226 }], ground: false,
    })
  }
  {
    const hip: V = [100, GROUND - 14]
    const base: Pose = { hip, torso: 90, armN: { a: 97, b: 97 }, legN: { a: -90, b: -90 }, footN: 0, head: 6 }
    add_({ id: 'y-raise', view: 'side', box: [10, 110, 230, 126], ...liftFirst(base, { ...base, armN: { a: 80, b: 78 }, head: 12 }), equip: [] })
  }

  return list
}

export const ANIMS: Record<string, AnimDef> = Object.fromEntries(defs().map((d) => [d.id, d]))

// ---------- timing ----------

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

export function cycleLength(d: AnimDef): number {
  return d.hold ? 4 : d.durs.reduce((a, b) => a + b, 0) + d.holds.reduce((a, b) => a + b, 0)
}

/** Pose at time t (seconds). Holds breathe gently. */
export function poseAt(d: AnimDef, t: number): Pose {
  if (d.hold) {
    const b = Math.sin((t / 4) * Math.PI * 2)
    const p = d.keys[0]
    return { ...p, shrug: (p.shrug ?? 0) + b * 0.9, spine: (p.spine ?? 0) + b * 0.06 }
  }
  const total = cycleLength(d)
  let r = ((t % total) + total) % total
  const n = d.keys.length
  for (let i = 0; i < n; i++) {
    if (r < d.holds[i]) return d.keys[i]
    r -= d.holds[i]
    if (r < d.durs[i]) return lerpPose(d.keys[i], d.keys[(i + 1) % n], ease(r / d.durs[i]))
    r -= d.durs[i]
  }
  return d.keys[0]
}

/** The two poses shown side by side when motion is reduced. */
export function startEnd(d: AnimDef): [Pose, Pose] {
  if (d.keys.length === 1) return [d.keys[0], d.keys[0]]
  if (d.id === 'open-book') return [d.keys[0], d.keys[3]]
  return [d.keys[0], d.keys[1]]
}
