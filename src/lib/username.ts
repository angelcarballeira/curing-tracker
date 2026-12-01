export type UsernameProblem = 'too-short' | 'too-long' | 'invalid-chars'

const MIN_LENGTH = 3
const MAX_LENGTH = 20

// Returns null when the username is valid, or the reason when it is not.
export function validateUsername(value: string): UsernameProblem | null {
  if (value.length < MIN_LENGTH) return 'too-short'
  if (value.length > MAX_LENGTH) return 'too-long'
  if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'invalid-chars'
  return null
}