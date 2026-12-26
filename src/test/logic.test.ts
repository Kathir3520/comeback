import { describe, expect, it } from 'vitest'
import { addDays, diffDays, parseISO, toISO, weekday } from '../lib/date'
import { getDay, moveBlockReason, phase3Eligible, phaseFor, trainingPhase } from '../lib/plan'
import { smallestIncrease, suggestNext, tenPercentLess } from '../lib/progression'
import { evaluateStage, passCount, pushupPassed, recordPullupPass, recordPushupPass } from '../lib/pullupRules'
import { foodProtein, lunchProtein, totalProtein, vegPairFor, wheyAllowed } from '../lib/protein'
import { defaultState, emptyFoodDay, type LoggedSet, type ScheduleEdits, type Session } from '../lib/state'
import { importJSON, exportJSON, loadState, normalize, STORAGE_KEY } from '../lib/storage'

const edits = (): ScheduleEdits => ({ moves: {}, missed: [], noGym: [], added: {}, short: [], marchConfirmed: false })
const sets = (...reps: number[]): LoggedSet[] => reps.map((r) => ({ reps: r, weight: 10, doneAt: 0 }))

describe('dates use the local calendar', () => {
  it('round-trips local dates and counts days', () => {
    expect(toISO(parseISO('2027-01-04'))).toBe('2027-01-04')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-12-28', '2027-01-04')).toBe(7)
    expect(weekday('2026-12-28')).toBe(1) // Monday
  })
})

describe('schedule', () => {
  it('starts on 28 December', () => {
    expect(getDay('2026-12-26').kind).toBe('before')
    expect(getDay('2026-12-27').workout).toBeUndefined()
    expect(getDay('2026-12-28').workout).toBe('E2')
    expect(getDay('2026-12-29').workout).toBe('E1')
  })
  it('matches the key test dates', () => {
    const a = getDay('2027-01-04')
    expect(a.workout).toBe('A')
    expect(a.phase?.phase).toBe(2)
    expect(getDay('2027-01-05').kind).toBe('rest')
    expect(getDay('2027-01-25').kind).toBe('cat1')
    expect(getDay('2027-01-25').workout).toBeUndefined()
    expect(getDay('2027-02-06').kind).toBe('class')
    expect(getDay('2027-02-06').workout).toBeUndefined()
    const m = getDay('2027-03-01')
    expect(m.workout).toBe('A')
    expect(m.provisional).toBe(true)
    expect(getDay('2027-03-01', { ...edits(), marchConfirmed: true }).provisional).toBe(false)
    expect(getDay('2027-03-22').kind).toBe('finished')
  })
  it('never puts a workout on a CAT or FAT day', () => {
    for (let d = '2027-01-23'; d <= '2027-01-30'; d = addDays(d, 1)) expect(getDay(d).workout).toBeUndefined()
    const e = { ...edits(), added: { '2027-03-01': 'fat' as const } }
    expect(getDay('2027-03-01', e).workout).toBeUndefined()
    expect(getDay('2027-03-01', e).cancelled?.workout).toBe('A')
    expect(moveBlockReason('2027-01-25', edits())).toMatch(/CAT or FAT/)
  })
  it('blocks Tuesday and Thursday gym during term', () => {
    expect(moveBlockReason('2027-01-05', edits())).toMatch(/Tuesdays or Thursdays/)
    expect(moveBlockReason('2027-01-10', edits())).toBeNull()
  })
  it('moves, misses and cancels sessions', () => {
    const e = { ...edits(), moves: { '2027-01-04': '2027-01-10' } }
    expect(getDay('2027-01-04', e).workout).toBeUndefined()
    expect(getDay('2027-01-10', e).workout).toBe('A')
    expect(getDay('2027-01-06', { ...edits(), noGym: ['2027-01-06'] }).kind).toBe('nogym')
    expect(getDay('2027-01-06', { ...edits(), short: ['2027-01-06'] }).workout).toBe('SHORT')
    expect(getDay('2027-01-06', { ...edits(), missed: ['2027-01-06'] }).missed).toBe(true)
  })
})

describe('phases', () => {
  it('uses the right phase for each date', () => {
    expect(phaseFor('2026-12-28')?.phase).toBe(1)
    expect(phaseFor('2027-01-03')?.phase).toBe(1)
    expect(phaseFor('2027-01-04')?.phase).toBe(2)
    expect(phaseFor('2027-02-07')?.phase).toBe(2)
    expect(phaseFor('2027-02-08')?.phase).toBe(3)
    expect(trainingPhase('2026-12-26').rir).toBe(4)
  })
  it('only offers Phase 3 extra sets after a complete, manageable week', () => {
    const state = { sessions: [] as Session[], schedule: edits() }
    expect(phase3Eligible('2027-02-01', state).ok).toBe(false)
    // Week of 1-7 Feb has sessions on Mon, Wed, Fri, Sat; none done.
    expect(phase3Eligible('2027-02-08', state).ok).toBe(false)
    const done = (date: string, rating: 'easy' | 'good' | 'hard'): Session =>
      ({
        id: date, date, plannedDate: date, workoutId: getDay(date).workout!, status: 'done', startedAt: 0, endedAt: 1, index: 0, phase: 2,
        items: [{ kind: 'exercise', exerciseId: 'flat-db-press', rating, log: [] }],
      }) as unknown as Session
    const planned = ['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07'].filter((d) => getDay(d).workout)
    expect(phase3Eligible('2027-02-08', { sessions: planned.map((d) => done(d, 'good')), schedule: edits() }).ok).toBe(true)
    expect(phase3Eligible('2027-02-08', { sessions: planned.map((d) => done(d, 'hard')), schedule: edits() }).ok).toBe(false)
  })
})

describe('progression rules', () => {
  it('rounds weight changes to the dumbbell step', () => {
    expect(tenPercentLess(15, 2.5)).toBe(12.5)
    expect(tenPercentLess(10, 2.5)).toBe(7.5)
    expect(smallestIncrease(12.5, 2.5)).toBe(15)
    expect(smallestIncrease(10, 1)).toBe(11)
  })
  const base = { exerciseId: 'one-arm-row', min: 8, max: 10, sets: 3, step: 2.5, date: '2027-01-11' }
  it('adds the smallest jump at the top of the range when it felt Easy or Good', () => {
    const s = suggestNext({ ...base, last: { date: '2027-01-04', sets: sets(10, 10, 10), planned: 3, min: 8, max: 10, rating: 'good' } })
    expect(s.kind).toBe('increase')
    expect(s.weight).toBe(12.5)
  })
  it('drops about 10% after Too hard or a missed minimum', () => {
    expect(suggestNext({ ...base, last: { date: '2027-01-04', sets: sets(10, 9, 8), planned: 3, min: 8, max: 10, rating: 'hard' } }).weight).toBe(7.5)
    const missed = suggestNext({ ...base, last: { date: '2027-01-04', sets: sets(8, 7, 6), planned: 3, min: 8, max: 10, rating: 'good' } })
    expect(missed.kind).toBe('decrease')
    expect(missed.text).toMatch(/1 fewer set/)
  })
  it('holds otherwise', () => {
    expect(suggestNext({ ...base, last: { date: '2027-01-04', sets: sets(10, 9, 9), planned: 3, min: 8, max: 10, rating: 'good' } }).kind).toBe('hold')
  })
  it('never invents a starting weight', () => {
    const s = suggestNext({ ...base })
    expect(s.kind).toBe('start')
    expect(s.weight).toBeUndefined()
  })
  it('follows the flat dumbbell press plan', () => {
    const fp = { exerciseId: 'flat-db-press', min: 8, max: 10, sets: 3, step: 2.5 }
    expect(suggestNext({ ...fp, date: '2026-12-29' }).weight).toBe(7.5)
    const p1 = { date: '2026-12-29', sets: sets(10, 10), planned: 2, min: 8, max: 10, rating: 'good' as const }
    expect(suggestNext({ ...fp, date: '2027-01-04', last: p1 }).weight).toBe(12.5)
    const at125 = (rating: 'good' | 'hard') => ({ date: '2027-01-04', sets: sets(9, 9, 8).map((x) => ({ ...x, weight: 12.5 })), planned: 3, min: 8, max: 10, rating })
    expect(suggestNext({ ...fp, date: '2027-01-11', last: at125('good') }).weight).toBe(15)
    expect(suggestNext({ ...fp, date: '2027-01-11', last: at125('hard') }).kind).toBe('decrease')
  })
  it('uses about 10% less after exams and on very sore days', () => {
    const last = { date: '2027-01-18', sets: sets(10, 10, 10), planned: 3, min: 8, max: 10, rating: 'good' as const }
    expect(suggestNext({ ...base, date: '2027-02-01', last, afterExams: true }).kind).toBe('afterExams')
    const easy = suggestNext({ ...base, date: '2027-02-01', last, easy: true })
    expect(easy.kind).toBe('easy')
    expect(easy.weight).toBeLessThan(12.5)
  })
})

describe('pull-up stages', () => {
  const t = (seconds: number): LoggedSet => ({ seconds, doneAt: 0 })
  const r = (reps: number, extra: Partial<LoggedSet> = {}): LoggedSet => ({ reps, doneAt: 0, ...extra })
  it('checks each stage pass test', () => {
    expect(evaluateStage(1, [{ exerciseId: 'dead-hang', log: [t(20), t(30)] }, { exerciseId: 'scap-pull', log: [r(8), r(8)] }]).passed).toBe(true)
    expect(evaluateStage(1, [{ exerciseId: 'dead-hang', log: [t(25)] }, { exerciseId: 'scap-pull', log: [r(8), r(8)] }]).passed).toBe(false)
    expect(evaluateStage(2, [{ exerciseId: 'foot-pullup', log: [r(8, { help: 'light' }), r(8, { help: 'light' }), r(8, { help: 'more' })] }]).passed).toBe(false)
    expect(evaluateStage(3, [{ exerciseId: 'slow-lowering', log: [r(3, { lowerSec: 8 }), r(3, { lowerSec: 8 }), r(3, { lowerSec: 9 })] }]).passed).toBe(true)
    expect(evaluateStage(4, [{ exerciseId: 'top-hold', log: [t(15)] }, { exerciseId: 'light-help-pullup', log: [r(5, { help: 'little' }), r(5, { help: 'none' }), r(5, { help: 'little' })] }]).passed).toBe(true)
    const five = evaluateStage(5, [{ exerciseId: 'pullup-attempt', log: [r(1, { result: 'chin' })] }])
    expect(five.passed).toBe(false)
    expect(five.chinUp).toBe(true)
  })
  it('moves up only after passing in 2 separate sessions', () => {
    let st = defaultState().pullup
    st = recordPullupPass(st, '2027-01-04', 's1').state
    st = recordPullupPass(st, '2027-01-04', 's1').state
    expect(st.stage).toBe(1)
    expect(passCount(st)).toBe(1)
    const res = recordPullupPass(st, '2027-01-08', 's2')
    expect(res.advanced).toBe(true)
    expect(res.state.stage).toBe(2)
  })
  it('records the first pull-up at stage 5', () => {
    const res = recordPullupPass({ ...defaultState().pullup, stage: 5 }, '2027-03-01', 's9')
    expect(res.firstPullup).toBe(true)
    expect(res.state.pullUp).toBe('2027-03-01')
  })
  it('moves along the push-up path after 2 x 10 in 2 sessions', () => {
    expect(pushupPassed([r(10), r(10)])).toBe(true)
    expect(pushupPassed([r(10), r(9)])).toBe(false)
    let p = { level: 1, passes: [] as { level: number; date: string; sessionId: string }[] }
    p = recordPushupPass(p, 1, '2027-01-04', 'a').state
    const res = recordPushupPass(p, 1, '2027-01-08', 'b')
    expect(res.advanced).toBe(true)
    expect(res.state.level).toBe(2)
  })
})

describe('protein totals', () => {
  it('adds ticked food', () => {
    const d = emptyFoodDay()
    d.ticks = { eggs: true, chicken: true }
    expect(foodProtein(d)).toBe(47)
  })
  it('counts lunch at 25 g with chicken, 15 g without', () => {
    const d = emptyFoodDay()
    d.ticks = { lunch: true }
    expect(lunchProtein(d)).toBe(15)
    d.lunchChicken = true
    expect(lunchProtein(d)).toBe(25)
  })
  it('never counts lunch rice twice', () => {
    const d = emptyFoodDay()
    d.ticks = { lunch: true, rice: true }
    d.lunchRice = true
    expect(foodProtein(d)).toBe(18 + 15 - 7)
    d.ticks.rice = false
    expect(foodProtein(d)).toBe(15)
  })
  it('adds one scoop of whey and limits it on rest days', () => {
    const d = emptyFoodDay()
    d.ticks = { eggs: true }
    d.whey = true
    expect(totalProtein(d)).toBe(24 + 27)
    const full = emptyFoodDay()
    full.ticks = { eggs: true, chicken: true, oats: true, 'banana-milk': true, rice: true, veg: true, lunch: true }
    full.lunchChicken = true
    expect(foodProtein(full)).toBeGreaterThanOrEqual(110)
    expect(wheyAllowed(full, false)).toBe(false)
    expect(wheyAllowed(full, true)).toBe(true)
  })
  it('suggests a different vegetable pair on consecutive days', () => {
    const a = vegPairFor('2027-01-04')
    expect(a[0]).not.toBe(a[1])
    expect(vegPairFor('2027-01-05')).not.toEqual(a)
  })
})

describe('storage', () => {
  it('survives broken or partial data', () => {
    expect(normalize(null).v).toBe(1)
    expect(normalize({ settings: { step: 1 } }).settings.step).toBe(1)
    const mem = new Map<string, string>()
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size }, clear: () => mem.clear() } as Storage
    mem.set(STORAGE_KEY, '{not json')
    expect(loadState(storage).sessions).toEqual([])
    expect([...mem.keys()].some((k) => k.startsWith(`${STORAGE_KEY}.broken`))).toBe(true)
  })
  it('exports and imports a backup', () => {
    const s = defaultState()
    s.bodyWeight['2027-01-04'] = 61.2
    expect(importJSON(exportJSON(s)).bodyWeight['2027-01-04']).toBe(61.2)
    expect(() => importJSON('{"hello":1}')).toThrow(/Comeback backup/)
  })
})
