import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Field, { inputClass } from '../../components/Field'
import { es } from '../../i18n/es'
import { authErrorMessage } from './authErrors'
import { useAuth } from './useAuth'

const submitClass =
  'w-full rounded-lg bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700 disabled:opacity-50'

// Step 1: ask for the email and send the link.
function RequestForm() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  // An expired or already used link comes back with an error in the URL.
  const linkWasInvalid = window.location.hash.includes('error')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsBusy(true)
    setError(null)
    try {
      await sendPasswordReset(email.trim())
      setSent(true) // same message whether the email exists or not
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">{es.auth.resetTitle}</h1>

      {linkWasInvalid && !sent && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {es.auth.resetLinkInvalid}
        </p>
      )}

      {sent ? (
        <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
          {es.auth.resetSent}
        </p>
      ) : (
        <>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {es.auth.resetIntro}
          </p>
          <Field label={es.auth.email} htmlFor="resetEmail">
            <input
              id="resetEmail"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <button type="submit" disabled={isBusy} className={submitClass}>
            {isBusy ? es.auth.busy : es.auth.resetSend}
          </button>
        </>
      )}

      <Link
        to="/login"
        className="block text-center text-sm text-emerald-600 underline dark:text-emerald-400"
      >
        {es.auth.backToLogin}
      </Link>
    </form>
  )
}

// Step 2: the user came from the email link, so choose the new password.
function NewPasswordForm() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password !== repeat) {
      setError(es.auth.passwordsDiffer)
      return
    }
    setIsBusy(true)
    setError(null)
    try {
      await updatePassword(password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(authErrorMessage(err))
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">{es.auth.newPasswordTitle}</h1>

      <Field label={es.auth.password} htmlFor="newPassword" hint={es.auth.passwordHint}>
        <input
          id="newPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field label={es.auth.repeatPassword} htmlFor="newRepeat">
        <input
          id="newRepeat"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          className={inputClass}
        />
      </Field>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button type="submit" disabled={isBusy} className={submitClass}>
        {isBusy ? es.auth.busy : es.auth.newPasswordSubmit}
      </button>
    </form>
  )
}

export default function ResetPasswordPage() {
  const { isRecovering } = useAuth()
  return isRecovering ? <NewPasswordForm /> : <RequestForm />
}