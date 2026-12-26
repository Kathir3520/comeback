// Shared types for Comeback. All dates are local calendar dates as "YYYY-MM-DD".
export type ISODate = string

export type MuscleKey =
  | 'chest'
  | 'upperChest'
  | 'frontDelt'
  | 'sideDelt'
  | 'rearDelt'
  | 'triceps'
  | 'biceps'
  | 'forearms'
  | 'lats'
  | 'upperBack'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'neck'

/** How a set is logged in the workout player. */
export type LogType =
  | 'weight' // weight + reps
  | 'reps' // reps only (bodyweight)
  | 'time' // seconds timer
  | 'reps-help' // reps + how much help from the legs
  | 'reps-lower' // reps + shortest lowering time in seconds
  | 'attempt' // pull-up attempt: none / chin-up / pull-up

export type ExerciseId = string

export interface Exercise {
  id: ExerciseId
  name: string
  /** Default target text, used when this exercise is a swap. */
  target: string
  muscles: MuscleKey[]
  log: LogType
  /** Weight is optional (0 = bodyweight) for 'weight' exercises. */
  bodyweightOk?: boolean
  /** Timed exercise that may also record the dumbbell weight. */
  timedWeight?: boolean
  /** Three short form steps. */
  steps: [string, string, string]
  /** One common mistake. */
  mistake: string
  /** Animation id (defaults to the exercise id). */
  anim?: string
  /** Push-up path level (0 = wall ... 4 = floor). */
  pushupLevel?: number
}

export type WorkoutId = 'E1' | 'E2' | 'A' | 'B' | 'C' | 'D' | 'SHORT'

export interface WorkoutItem {
  ex: ExerciseId
  sets: number
  min: number
  max: number
  unit: 'reps' | 'sec'
  /** Rest after each set, in seconds. */
  rest: number
  target?: string
  swap?: ExerciseId
  perSide?: boolean
  /** Extra note such as a weight range. */
  note?: string
  /** Resolve this item to the user's current push-up level. */
  pushupPath?: boolean
  /** Slow lowering cue, e.g. 3 seconds down. */
  tempo?: string
}

export interface PullupBlock {
  pullup: true
  minutes: number
}

export type WorkoutStep = WorkoutItem | PullupBlock

export interface Workout {
  id: WorkoutId
  name: string
  focus: string
  minutes: number
  steps: WorkoutStep[]
}

export type DayKind =
  | 'gym'
  | 'rest'
  | 'cat1'
  | 'cat2'
  | 'fat'
  | 'study'
  | 'holiday'
  | 'class'
  | 'vibrance'
  | 'nogym'
  | 'before'
  | 'finished'

export type Rating = 'easy' | 'good' | 'hard'

export type HelpLevel = 'more' | 'light' | 'little' | 'none'

export interface PhaseInfo {
  phase: 1 | 2 | 3
  name: string
  start: ISODate
  end: ISODate
  /** Reps to leave in reserve. */
  rir: number
  effort: string
}

export interface FoodItem {
  id: string
  label: string
  detail?: string
  /** Approximate protein in grams used for totals. */
  protein: number
  /** Range shown to the user. */
  proteinText: string
}

export interface PullupStageItem {
  ex: ExerciseId
  sets: number
  min: number
  max: number
  unit: 'reps' | 'sec'
  rest: number
  note?: string
}

export interface PullupStage {
  stage: 1 | 2 | 3 | 4 | 5
  name: string
  practiceText: string
  passText: string
  items: PullupStageItem[]
}
