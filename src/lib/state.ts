import type { HelpLevel, ISODate, Rating, WorkoutId } from '../data/types'

export interface LoggedSet {
  weight?: number
  reps?: number
  seconds?: number
  help?: HelpLevel
  lowerSec?: number
  result?: 'none' | 'chin' | 'pull'
  doneAt: number
}

export type ItemKind = 'warmup' | 'exercise' | 'pullup' | 'cooldown' | 'posture'

export interface SessionItem {
  key: string
  kind: ItemKind
  exerciseId: string
  originalId: string
  swapId?: string
  sets: number
  min: number
  max: number
  unit: 'reps' | 'sec'
  rest: number
  target: string
  perSide?: boolean
  note?: string
  pushupPath?: boolean
  log: (LoggedSet | null)[]
  rating?: Rating
  skipped?: boolean
  /** Weight suggestion text shown in the player. */
  hint?: string
  hintWeight?: number
}

export type SessionWorkout = WorkoutId | 'POSTURE'

export interface Session {
  id: string
  date: ISODate
  /** Calendar date the session was planned for (differs when moved). */
  plannedDate: ISODate
  workoutId: SessionWorkout
  easy: boolean
  extraSet: boolean
  afterExams: boolean
  noBar: boolean
  phase: 1 | 2 | 3
  startedAt: number
  endedAt?: number
  status: 'active' | 'done' | 'ended'
  index: number
  items: SessionItem[]
  rest?: { endsAt: number; total: number }
  timer?: { key: string; set: number; startedAt: number }
  pullupStage?: number
  summary?: SessionSummary
}

export interface SessionSummary {
  minutes: number
  setsDone: number
  prs: string[]
  pullupMessage?: string
  pushupMessage?: string
}

export type AddedDayType = 'cat2' | 'fat' | 'holiday'

export interface ScheduleEdits {
  /** from planned date -> new date */
  moves: Record<ISODate, ISODate>
  missed: ISODate[]
  noGym: ISODate[]
  added: Record<ISODate, AddedDayType>
  short: ISODate[]
  marchConfirmed: boolean
}

export interface FoodDay {
  ticks: Record<string, boolean>
  lunchChicken: boolean
  lunchRice: boolean
  veg: string[]
  creatine: boolean
  whey: boolean
}

export interface CheckIn {
  date: ISODate
  weight?: number
  pushups?: number
  trousers?: 'loose' | 'same' | 'tight'
  chest?: number
  waist?: number
  arm?: number
  thigh?: number
}

export interface PullupState {
  stage: 1 | 2 | 3 | 4 | 5
  passes: { stage: number; date: ISODate; sessionId: string }[]
  chinUp?: ISODate
  pullUp?: ISODate
  celebrated?: boolean
  noBar?: boolean
}

export interface PushupState {
  level: number
  passes: { level: number; date: ISODate; sessionId: string }[]
}

export interface AppState {
  v: 1
  settings: { theme: 'system' | 'light' | 'dark'; step: number }
  sessions: Session[]
  activeId?: string
  /** Last weight chosen for each exercise, in kg per hand. */
  memory: Record<string, number>
  schedule: ScheduleEdits
  food: Record<ISODate, FoodDay>
  water: Record<ISODate, number>
  bodyWeight: Record<ISODate, number>
  checkins: CheckIn[]
  pullup: PullupState
  pushup: PushupState
}

export function defaultState(): AppState {
  return {
    v: 1,
    settings: { theme: 'system', step: 2.5 },
    sessions: [],
    memory: {},
    schedule: { moves: {}, missed: [], noGym: [], added: {}, short: [], marchConfirmed: false },
    food: {},
    water: {},
    bodyWeight: {},
    checkins: [],
    pullup: { stage: 1, passes: [] },
    pushup: { level: 1, passes: [] },
  }
}

export function emptyFoodDay(): FoodDay {
  return { ticks: {}, lunchChicken: false, lunchRice: true, veg: [], creatine: false, whey: false }
}
