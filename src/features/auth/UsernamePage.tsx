import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import Field, { inputClass } from '../../components/Field'
import { es } from '../../i18n/es'
import { validateUsername } from '../../lib/username'
import { authErrorMessage, isUniqueViolation } from './authErrors'
import { useAuth } from './useAuth'

export default function UsernamePage() {
  const { session, profile, saveUsername } = useAuth()
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  if (session === undefined || (session && profile === undefined)) return null
  if (!session) return <Navigate to="/login" replace />
  if (profile) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const value = username.trim()

    // Friendly check first. The database repeats it as a safety net.
    const problem = validateUsername(value)
    if (problem) {
      setError(es.auth.usernameErrors[problem])
      return
    }

    setIsBusy(true)
    setError(null)
    try {
      await saveUsername(value)
      // The profile now exists, so this page redirects to the dashboard.
    } catch (err) {
      setError(isUniqueViolation(err) ? es.auth.usernameTaken : authErrorMessage(err))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">{es.auth.usernameTitle}</h1>

      <Field label={es.auth.usernameLabel} htmlFor="username" hint={es.auth.usernameHint}>
        <input
          id="username"
          required
          autoComplete="username"
          autoCapitalize="none"
          maxLength={20}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value)
            setError(null)
          }}
          className={inputClass}
        />
      </Field>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isBusy}
        className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {isBusy ? es.auth.busy : es.auth.usernameSubmit}
      </button>
    </form>
  )
}