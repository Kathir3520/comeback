import type { PullupStage } from './types'

export const PULLUP_STAGES: PullupStage[] = [
  {
    stage: 1,
    name: 'Hang and shoulder-blade pulls',
    practiceText: 'Dead hang 3 x 10-20 sec, then shoulder-blade pulls 2 x 5. Arms stay straight; pull your shoulders down away from your ears.',
    passText: 'One 30-sec hang and 2 x 8 shoulder-blade pulls.',
    items: [
      { ex: 'dead-hang', sets: 3, min: 10, max: 20, unit: 'sec', rest: 90 },
      { ex: 'scap-pull', sets: 2, min: 5, max: 5, unit: 'reps', rest: 90 },
    ],
  },
  {
    stage: 2,
    name: 'Foot-assisted pull-ups',
    practiceText: 'Pull-ups 3 x 5 with your feet on a stable bench or box. Use the legs only as much as needed. A resistance band is optional.',
    passText: '3 x 8 with light help from the legs.',
    items: [{ ex: 'foot-pullup', sets: 3, min: 5, max: 5, unit: 'reps', rest: 90 }],
  },
  {
    stage: 3,
    name: 'Slow lowering',
    practiceText: '3 x 3. Step up to the top, then lower for 3-5 sec. Step up again each time. Do not jump.',
    passText: '3 x 3 with every lowering lasting 8 sec.',
    items: [{ ex: 'slow-lowering', sets: 3, min: 3, max: 3, unit: 'reps', rest: 90 }],
  },
  {
    stage: 4,
    name: 'Top hold and light help',
    practiceText: 'Hold the top for 5-10 sec x 2, then 3 x 3-5 pull-ups with very little foot help.',
    passText: 'One 15-sec top hold and 3 x 5 with very little help.',
    items: [
      { ex: 'top-hold', sets: 2, min: 5, max: 10, unit: 'sec', rest: 90 },
      { ex: 'light-help-pullup', sets: 3, min: 3, max: 5, unit: 'reps', rest: 90 },
    ],
  },
  {
    stage: 5,
    name: 'First pull-up',
    practiceText: '3 single attempts with 2 min rest, then 2 slow lowerings. A chin-up (palms facing you) is your first milestone. Then work towards the palms-away pull-up.',
    passText: '1 full clean rep from straight arms to chin over the bar.',
    items: [
      { ex: 'pullup-attempt', sets: 3, min: 1, max: 1, unit: 'reps', rest: 120 },
      { ex: 'slow-lowering', sets: 2, min: 1, max: 1, unit: 'reps', rest: 90 },
    ],
  },
]

/** Passing a stage in this many separate sessions moves you to the next stage. */
export const PASSES_NEEDED = 2

/** When there is no safe bar. */
export const NO_BAR_ALTERNATIVE = {
  text: 'No safe bar today? Do slow lat pulldowns 3 x 8 with 3-sec lowering, or two-dumbbell bent-over rows.',
  item: { ex: 'slow-lat-pulldown', sets: 3, min: 8, max: 8, unit: 'reps' as const, rest: 90 },
  swap: 'two-db-row',
}

export const PULLUP_CUES = ['Pull your elbows towards your pockets.', 'Do not swing.', 'Keep your ribs down.']

export const PULLUP_HONEST =
  'A first pull-up can take a few months. There is no set date. Every stage you pass is real progress.'

export const PULLUP_BUILDERS =
  'Lat pulldowns, rows, curls and hangs all build your pull-up, even on days without practice.'

export const PULLUP_SAFETY = 'Use only a fixed, strong bar. Stop for sharp elbow or shoulder pain.'

export const PUSHUP_PATH_TEXT =
  'Wall, then high bench, low bench, knees and floor. Move down a level after 2 x 10 clean reps in 2 sessions.'

export const SAFETY_NOTE =
  'Stop for sharp pain. Get medical help for chest pain, fainting or unusual breathlessness.'
