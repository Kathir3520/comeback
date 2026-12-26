import type { Workout, WorkoutId, WorkoutItem } from './types'

const item = (
  ex: string,
  sets: number,
  min: number,
  max: number,
  rest: number,
  target: string,
  swap?: string,
  extra: Partial<WorkoutItem> = {},
): WorkoutItem => ({ ex, sets, min, max, unit: 'reps', rest, target, swap, ...extra })

const timed = (
  ex: string,
  sets: number,
  min: number,
  max: number,
  rest: number,
  target: string,
  swap?: string,
  extra: Partial<WorkoutItem> = {},
): WorkoutItem => ({ ex, sets, min, max, unit: 'sec', rest, target, swap, ...extra })

export const WORKOUTS: Record<WorkoutId, Workout> = {
  E1: {
    id: 'E1', name: 'Easy upper body', focus: 'Light practice for the upper body', minutes: 40,
    steps: [
      timed('dead-hang', 2, 10, 10, 60, 'grip and back', 'db-hold', { note: 'Feet lightly on a box if needed' }),
      item('flat-db-press', 2, 10, 10, 90, 'chest', 'floor-db-press', { note: '7.5-10 kg per hand' }),
      item('one-arm-row', 2, 10, 10, 60, 'back', 'chest-supported-row', { perSide: true, note: 'Light' }),
      item('lateral-raise', 2, 10, 10, 60, 'side shoulders', 'one-arm-lateral-raise', { note: 'Very light' }),
      item('db-curl', 2, 10, 10, 60, 'biceps', 'seated-curl', { note: 'Light' }),
      item('pushup-high', 2, 5, 5, 60, 'chest and core', 'pushup-wall', { pushupPath: true }),
    ],
  },
  E2: {
    id: 'E2', name: 'Easy legs and core', focus: 'Light practice for legs and core', minutes: 40,
    steps: [
      item('box-squat-bw', 2, 10, 10, 60, 'thighs and glutes', 'sit-to-stand'),
      item('rdl', 2, 10, 10, 90, 'hamstrings and glutes', 'glute-bridge', { note: 'Light' }),
      item('lat-pulldown', 2, 10, 10, 90, 'wide back', 'two-db-row', { note: 'Light' }),
      item('calf-raise', 2, 12, 12, 45, 'calves', 'seated-calf-raise'),
      item('dead-bug', 2, 6, 6, 45, 'deep core', 'heel-taps', { perSide: true }),
      timed('knee-plank', 2, 15, 15, 45, 'core', 'wall-plank'),
    ],
  },
  A: {
    id: 'A', name: 'Chest, shoulders, triceps', focus: 'Push day with pull-up practice', minutes: 65,
    steps: [
      { pullup: true, minutes: 8 },
      item('flat-db-press', 3, 8, 10, 120, 'chest', 'floor-db-press'),
      item('incline-db-press', 2, 8, 12, 90, 'upper chest', 'pushup-low'),
      item('seated-shoulder-press', 2, 8, 10, 90, 'shoulders', 'standing-shoulder-press'),
      item('lateral-raise', 2, 12, 15, 60, 'side shoulders', 'one-arm-lateral-raise'),
      item('overhead-triceps', 2, 10, 12, 60, 'triceps', 'lying-triceps'),
      item('pushup-low', 2, 5, 10, 60, 'chest and core', 'pushup-wall', { pushupPath: true }),
    ],
  },
  B: {
    id: 'B', name: 'Legs, core, forearms', focus: 'Lower body, core and grip', minutes: 60,
    steps: [
      item('goblet-squat', 3, 8, 12, 120, 'thighs and glutes', 'db-box-squat'),
      item('rdl', 3, 8, 10, 120, 'hamstrings and glutes', 'weighted-glute-bridge'),
      item('reverse-lunge', 2, 6, 8, 90, 'thighs and glutes', 'low-step-up', { perSide: true, note: 'Bodyweight first' }),
      item('calf-raise', 2, 12, 15, 60, 'calves', 'seated-db-calf-raise'),
      timed('plank', 2, 15, 30, 60, 'core', 'knee-plank'),
      item('dead-bug', 2, 6, 8, 45, 'deep core', 'heel-taps', { perSide: true }),
      item('wrist-curl', 2, 12, 15, 45, 'forearms', 'towel-squeeze'),
      item('reverse-wrist-curl', 2, 12, 15, 45, 'forearms', 'towel-twist'),
    ],
  },
  C: {
    id: 'C', name: 'Back, rear shoulders, biceps', focus: 'Pull day with pull-up practice', minutes: 70,
    steps: [
      { pullup: true, minutes: 8 },
      item('lat-pulldown', 3, 8, 12, 120, 'wide back', 'two-db-row'),
      item('one-arm-row', 3, 8, 12, 90, 'back', 'chest-supported-row', { perSide: true }),
      item('db-pullover', 2, 10, 12, 90, 'lats and chest', 'floor-pullover'),
      item('rear-raise', 2, 12, 15, 60, 'rear shoulders and posture', 'incline-rear-raise'),
      item('db-curl', 2, 8, 12, 60, 'biceps', 'seated-curl'),
      item('hammer-curl', 2, 10, 12, 60, 'biceps and forearms', 'cross-hammer-curl'),
    ],
  },
  D: {
    id: 'D', name: 'Chest, arms, legs, core', focus: 'Full body to finish the week', minutes: 65,
    steps: [
      item('incline-db-press', 3, 8, 12, 120, 'upper chest', 'pushup-low'),
      item('goblet-squat', 2, 10, 12, 90, 'legs', 'bw-squat-slow'),
      item('pushup-low', 2, 5, 10, 90, 'chest and triceps', 'pushup-wall', { pushupPath: true }),
      item('lateral-raise', 2, 12, 15, 60, 'side shoulders', 'one-arm-lateral-raise'),
      item('incline-curl', 2, 8, 12, 60, 'biceps', 'db-curl'),
      item('lying-triceps', 2, 10, 12, 60, 'triceps', 'overhead-triceps'),
      timed('farmers-walk', 2, 20, 30, 60, 'grip, core and posture', 'farmers-hold'),
      item('reverse-crunch', 2, 8, 12, 60, 'abdomen', 'dead-bug'),
    ],
  },
  SHORT: {
    id: 'SHORT', name: 'Short full body', focus: 'About 40 minutes for busy or exam weeks', minutes: 40,
    steps: [
      item('goblet-squat', 2, 10, 10, 90, 'thighs and glutes', 'db-box-squat'),
      item('flat-db-press', 2, 8, 8, 90, 'chest', 'floor-db-press'),
      item('one-arm-row', 2, 10, 10, 60, 'back', 'chest-supported-row', { perSide: true }),
      item('rdl', 2, 10, 10, 90, 'hamstrings and glutes', 'weighted-glute-bridge'),
      item('db-curl', 2, 10, 10, 60, 'biceps', 'seated-curl'),
      timed('plank', 2, 20, 20, 45, 'core', 'knee-plank'),
    ],
  },
}

/** 8-minute warm-up before every workout. The last step is one light set of the first exercise. */
export const WARMUP: WorkoutItem[] = [
  timed('march', 1, 240, 240, 0, 'warm-up'),
  item('arm-circles', 1, 10, 10, 0, 'shoulders', undefined, { note: '10 each way' }),
  item('bw-squat', 1, 10, 10, 0, 'thighs and glutes'),
  item('hip-hinge', 1, 10, 10, 0, 'hamstrings and glutes'),
]

/** 4-minute cool-down. */
export const COOLDOWN: WorkoutItem[] = [
  timed('slow-walk', 1, 60, 60, 0, 'cool-down'),
  timed('doorway-stretch', 1, 20, 30, 0, 'chest'),
  timed('quad-stretch', 1, 20, 30, 0, 'front of thighs', undefined, { perSide: true }),
  timed('hamstring-stretch', 1, 20, 30, 0, 'back of thighs', undefined, { perSide: true }),
]

/** 12-minute posture routine for rest days. No equipment. */
export const POSTURE: WorkoutItem[] = [
  item('chin-tuck', 2, 10, 10, 20, 'neck posture'),
  timed('doorway-stretch', 2, 30, 30, 20, 'chest'),
  item('wall-slide', 2, 10, 10, 20, 'upper back and shoulders'),
  item('cat-cow', 1, 10, 10, 20, 'spine'),
  item('open-book', 1, 8, 8, 20, 'upper back and chest', undefined, { perSide: true }),
  item('y-raise', 2, 8, 8, 30, 'upper back'),
  item('glute-bridge', 2, 12, 12, 30, 'glutes'),
]

export const MAX_SESSION_MINUTES = 90
export const WRAP_UP_MINUTES = 80

export function isPullupBlock(step: Workout['steps'][number]): step is { pullup: true; minutes: number } {
  return 'pullup' in step
}

/** Phase 3: the first two weighted exercises of A, B, C and D get one extra set. */
export function phase3Indexes(workoutId: WorkoutId, weightedIds: (id: string) => boolean): number[] {
  if (!['A', 'B', 'C', 'D'].includes(workoutId)) return []
  const out: number[] = []
  WORKOUTS[workoutId].steps.forEach((s, i) => {
    if (out.length < 2 && !isPullupBlock(s) && weightedIds(s.ex)) out.push(i)
  })
  return out
}
