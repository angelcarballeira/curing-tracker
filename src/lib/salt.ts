// Default percentages, always relative to the weight of the piece.
export const DEFAULT_PCT = {
  salt: 2.5,
  cureSalt: 0.25, // depends on the product: the label wins
  sugar: 0,
} as const

// Usual range for salt in whole-muscle curing. Outside of it we only warn.
const USUAL_SALT_PCT = { min: 2, max: 3 }

export interface SaltRecipe {
  saltG: number
  cureSaltG: number
  sugarG: number
}

interface RecipeInput {
  weightG: number
  saltPct: number
  cureSaltPct: number
  sugarPct: number
}

// One decimal is enough for a kitchen scale, and avoids 3.7500000001.
const round1 = (n: number) => Math.round(n * 10) / 10

const amount = (weightG: number, pct: number) =>
  weightG > 0 && pct > 0 ? round1((weightG * pct) / 100) : 0

export function calculateSaltRecipe({
  weightG,
  saltPct,
  cureSaltPct,
  sugarPct,
}: RecipeInput): SaltRecipe {
  return {
    saltG: amount(weightG, saltPct),
    cureSaltG: amount(weightG, cureSaltPct),
    sugarG: amount(weightG, sugarPct),
  }
}

export function isUsualSaltPct(pct: number): boolean {
  return pct >= USUAL_SALT_PCT.min && pct <= USUAL_SALT_PCT.max
}