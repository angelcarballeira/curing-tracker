import { describe, expect, it } from 'vitest'
import { validateUsername } from './username'

describe('validateUsername', () => {
  it('accepts letters, numbers and underscores', () => {
    expect(validateUsername('juan_89')).toBeNull()
  })
  it('rejects short and long names', () => {
    expect(validateUsername('ab')).toBe('too-short')
    expect(validateUsername('a'.repeat(21))).toBe('too-long')
  })
  it('rejects spaces, accents and symbols', () => {
    expect(validateUsername('juan perez')).toBe('invalid-chars')
    expect(validateUsername('martín')).toBe('invalid-chars')
  })
})