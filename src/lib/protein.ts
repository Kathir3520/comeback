import { FOOD_ITEMS, LUNCH, SUPPLEMENTS, VEGETABLES } from '../data/food'
import type { ISODate } from '../data/types'
import { diffDays } from './date'
import type { FoodDay } from './state'

/** Approximate protein from food only (no whey). */
export function foodProtein(day: FoodDay): number {
  let total = 0
  for (const f of FOOD_ITEMS) if (day.ticks[f.id]) total += f.protein
  total += lunchProtein(day)
  return total
}

/**
 * Lunch protein. Rice in lunch is part of the daily rice, so when the daily rice item
 * is ticked too, the rice part of lunch is not counted a second time.
 */
export function lunchProtein(day: FoodDay): number {
  if (!day.ticks[LUNCH.id]) return 0
  const base = day.lunchChicken ? LUNCH.withChicken : LUNCH.withoutChicken
  return day.lunchRice && day.ticks['rice'] ? base - LUNCH.riceShare : base
}

/** Approximate protein ticked so far, including whey. */
export function totalProtein(day: FoodDay): number {
  return foodProtein(day) + (day.whey ? SUPPLEMENTS.whey.protein : 0)
}

/** On non-gym days whey is optional, only if food protein is under 110 g. */
export function wheyAllowed(day: FoodDay, gymDay: boolean): boolean {
  return gymDay || foodProtein(day) < 110 || day.whey
}

/** A different suggested vegetable pair each day. */
export function vegPairFor(date: ISODate): [string, string] {
  const n = VEGETABLES.length
  const k = ((diffDays('2026-01-01', date) % (n / 2)) + n / 2) % (n / 2)
  // Shift the second item so pairs change each cycle too.
  const cycle = Math.floor(diffDays('2026-01-01', date) / (n / 2))
  const a = VEGETABLES[(2 * k) % n]
  const b = VEGETABLES[(2 * k + 1 + 2 * (((cycle % 5) + 5) % 5)) % n]
  return [a, b === a ? VEGETABLES[(2 * k + 3) % n] : b]
}
