import { describe, expect, it } from 'vitest'
import { calculateSaltRecipe, isUsualSaltPct } from './salt'

describe('calculateSaltRecipe', () => {
  it('calculates grams from percentages of the piece weight', () => {
    const recipe = calculateSaltRecipe({
      weightG: 1500,
      saltPct: 2.5,
      cureSaltPct: 0.25,
      sugarPct: 1,
    })
    expect(recipe.saltG).toBe(37.5)
    expect(recipe.cureSaltG).toBe(3.8) // 3.75 rounded to one decimal
    expect(recipe.sugarG).toBe(15)
  })

  it('returns zeros without weight or with zero percentages', () => {
    expect(
      calculateSaltRecipe({ weightG: 0, saltPct: 2.5, cureSaltPct: 0.25, sugarPct: 0 }),
    ).toEqual({ saltG: 0, cureSaltG: 0, sugarG: 0 })
    expect(
      calculateSaltRecipe({ weightG: 1000, saltPct: 3, cureSaltPct: 0, sugarPct: 0 }).cureSaltG,
    ).toBe(0)
  })
})

describe('isUsualSaltPct', () => {
  it('accepts 2 to 3 % and rejects the rest', () => {
    expect(isUsualSaltPct(2.5)).toBe(true)
    expect(isUsualSaltPct(1.5)).toBe(false)
    expect(isUsualSaltPct(4)).toBe(false)
  })
})