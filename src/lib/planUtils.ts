import type { MealPlanMealKey } from '../types';

export const MEAL_PLAN_SLOTS: Array<{
  key: MealPlanMealKey;
  label: string;
}> = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
];

export function formatIncludedMeals(meals: MealPlanMealKey[]): string {
  return MEAL_PLAN_SLOTS.filter((slot) => meals.includes(slot.key))
    .map((slot) => slot.label)
    .join(' + ');
}
