import type { ISODate, PhaseInfo, WorkoutId } from './types'

export const PLAN_START: ISODate = '2026-12-28'
export const PLAN_END: ISODate = '2027-03-21'
/** Term starts after the winter break. No gym on Tuesdays or Thursdays during term. */
export const TERM_START: ISODate = '2027-01-04'
export const GYM_TIME = '4:00 pm'

export const PHASES: PhaseInfo[] = [
  {
    phase: 1, name: 'Ease in', start: '2026-12-28', end: '2027-01-03', rir: 4,
    effort: 'Finish every set feeling you could do 4 more reps. No hard sets. Leave the gym feeling fresh.',
  },
  {
    phase: 2, name: 'Build', start: '2027-01-04', end: '2027-02-07', rir: 2,
    effort: 'Finish sets with about 2 good reps left. Never train until failure.',
  },
  {
    phase: 3, name: 'Stronger', start: '2027-02-08', end: PLAN_END, rir: 2,
    effort: 'Same effort as Build: about 2 good reps left. One extra set on the first two weighted exercises, if you are ready.',
  },
]

/** Planned gym sessions up to the end of February. */
export const SESSIONS: Record<ISODate, WorkoutId> = {
  '2026-12-28': 'E2',
  '2026-12-29': 'E1',
  '2027-01-02': 'E2',
  '2027-01-03': 'E1',
  '2027-01-04': 'A',
  '2027-01-06': 'B',
  '2027-01-08': 'C',
  '2027-01-09': 'D',
  '2027-01-11': 'A',
  '2027-01-13': 'B',
  '2027-01-15': 'C',
  '2027-01-17': 'D',
  '2027-01-18': 'SHORT',
  '2027-01-20': 'SHORT',
  '2027-01-31': 'SHORT',
  '2027-02-01': 'A',
  '2027-02-03': 'B',
  '2027-02-05': 'C',
  '2027-02-07': 'D',
  '2027-02-08': 'A',
  '2027-02-10': 'B',
  '2027-02-12': 'C',
  '2027-02-13': 'D',
  '2027-02-15': 'A',
  '2027-02-17': 'B',
  '2027-02-19': 'C',
  '2027-02-20': 'D',
  '2027-02-22': 'SHORT',
  '2027-02-28': 'SHORT',
}

export const DAY_NOTES: Record<ISODate, string> = {
  '2027-01-15': 'Pongal',
}

export const CAT1_DATES: ISODate[] = [
  '2027-01-23', '2027-01-24', '2027-01-25', '2027-01-27', '2027-01-28', '2027-01-29', '2027-01-30',
]
export const CAT1_END: ISODate = '2027-01-30'

/** Holidays that are for study only. */
export const STUDY_HOLIDAYS: ISODate[] = ['2027-01-22', '2027-01-26']

export const HOLIDAYS: ISODate[] = [
  '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-09', '2027-01-10', '2027-01-15', '2027-01-16', '2027-01-17', '2027-01-31',
  '2027-02-07', '2027-02-13', '2027-02-14', '2027-02-20', '2027-02-21', '2027-02-28',
]

/** Class days with no gym. */
export const CLASS_DAYS: ISODate[] = ['2027-02-06']

export const VIBRANCE: ISODate[] = ['2027-02-24', '2027-02-25', '2027-02-26', '2027-02-27']

/** March 1 to 21: provisional weekly pattern until exam dates are added. 1 = Monday. */
export const MARCH_START: ISODate = '2027-03-01'
export const MARCH_END: ISODate = '2027-03-21'
export const MARCH_PATTERN: Partial<Record<number, WorkoutId>> = { 1: 'A', 3: 'B', 5: 'C', 6: 'D' }
