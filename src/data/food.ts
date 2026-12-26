import type { FoodItem } from './types'

export const PROTEIN_TARGET = { min: 110, max: 130 }
export const WATER_TARGET_ML = { min: 2500, max: 3000 }
export const GLASS_ML = 250

export const FOOD_ITEMS: FoodItem[] = [
  { id: 'eggs', label: '4 eggs', protein: 24, proteinText: 'about 24 g' },
  { id: 'chicken', label: '100 g chicken', protein: 23, proteinText: 'about 22-25 g' },
  {
    id: 'oats', label: 'Overnight oats', detail: '50 g oats + 200 ml milk + 1 banana',
    protein: 14, proteinText: 'about 14 g',
  },
  { id: 'banana-milk', label: '1 more banana + 200 ml milk', protein: 8, proteinText: 'about 8 g' },
  {
    id: 'rice', label: 'Rice with kolambu or sambar', detail: '3-4 cups cooked rice across the day, including lunch',
    protein: 18, proteinText: 'about 16-20 g',
  },
  { id: 'veg', label: '2 cups cooked vegetables', detail: 'Pick at least 2 below', protein: 5, proteinText: 'about 4-6 g' },
]

/** Lunch: one normal plate. Protein depends on whether it has chicken. */
export const LUNCH = {
  id: 'lunch',
  label: 'Lunch, 1 normal plate',
  detail: 'Prefer meals with vegetables. Biryani, fried rice or shawarma 2-3 times a week.',
  withChicken: 25,
  withoutChicken: 15,
  /**
   * Protein from the rice inside a rice lunch. The daily rice item already counts all
   * rice for the day (3-4 cups, about 5 g per cup), so this part is removed from lunch
   * when both are ticked. A normal plate has about 1.5 cups of rice.
   */
  riceShare: 7,
}

export const PUFFS_NOTE = 'Puffs: have less often. Banana and milk is the better daily snack.'

export const VEGETABLES = [
  'Carrot', 'Beetroot', 'Beans', 'Cabbage', 'Cauliflower', 'Drumstick',
  'Brinjal', "Lady's finger", 'Spinach', 'Tomato', 'Cucumber', 'Pumpkin',
]

export const SUPPLEMENTS = {
  time: '5:45 pm',
  timeMinutes: 17 * 60 + 45,
  creatine: {
    label: 'Creatine, 3-5 g',
    detail: 'Once every day, including rest and exam days. Mix with water, or with whey on gym days.',
  },
  whey: {
    label: 'Whey, 1 scoop',
    protein: 27,
    gymDetail: 'Gym days, evening only. Never more than 1 scoop a day.',
    otherDetail: 'Optional today. Only if food protein is under 110 g. Never more than 1 scoop a day.',
  },
}
