import { es } from '../../i18n/es'

const MESSAGES_BY_CODE: Record<string, string> = {
  invalid_credentials: es.auth.errors.invalidCredentials,
  email_not_confirmed: es.auth.errors.emailNotConfirmed,
  weak_password: es.auth.errors.weakPassword,
  user_already_exists: es.auth.errors.userExists,
  email_exists: es.auth.errors.userExists,
  email_address_invalid: es.auth.errors.invalidEmail,
  over_request_rate_limit: es.auth.errors.rateLimit,
  over_email_send_rate_limit: es.auth.errors.rateLimit,
  same_password: es.auth.errors.samePassword,
}

function getCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: unknown }).code)
  }
  return ''
}

export function authErrorMessage(error: unknown): string {
  // In a PWA, "no internet" is the most common failure, so we check it first.
  if (!navigator.onLine) return es.auth.errors.offline
  return MESSAGES_BY_CODE[getCode(error)] ?? es.auth.errors.generic
}

// Postgres code 23505 = "unique violation": the username already exists.
export function isUniqueViolation(error: unknown): boolean {
  return getCode(error) === '23505'
}