import type { ISODate } from '../data/types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date of a Date object. Never uses UTC. */
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local midnight for an ISO date. */
export function parseISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isISODate(s: unknown): s is ISODate {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  return toISO(parseISO(s)) === s
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Whole days from a to b (b - a), safe across daylight-saving changes. */
export function diffDays(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000)
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(s: ISODate): number {
  return parseISO(s).getDay()
}

/** Monday of the week containing s. */
export function weekStart(s: ISODate): ISODate {
  const wd = weekday(s)
  return addDays(s, wd === 0 ? -6 : 1 - wd)
}

export function todayISO(now: Date = new Date()): ISODate {
  const override = readTodayOverride()
  return override ?? toISO(now)
}

/** For testing only: ?today=YYYY-MM-DD in the URL pretends it is that date. */
export function readTodayOverride(): ISODate | null {
  try {
    if (typeof window === 'undefined') return null
    const v = new URLSearchParams(window.location.search).get('today')
    return isISODate(v) ? v : null
  } catch {
    return null
  }
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function formatLong(s: ISODate): string {
  const d = parseISO(s)
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export function formatShort(s: ISODate): string {
  const d = parseISO(s)
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
}

export function dayName(s: ISODate): string {
  return DAY_NAMES[weekday(s)]
}

export function monthName(m: number): string {
  return MONTHS[m]
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

export function minutesNow(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes()
}
