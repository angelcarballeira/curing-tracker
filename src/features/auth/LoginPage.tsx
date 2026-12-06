import { useState, type FormEvent } from 'react'
import Field, { inputClass } from '../../components/Field'
import { es } from '../../i18n/es'
import { authErrorMessage } from './authErrors'
import { useAuth } from './useAuth'
import { Link, Navigate } from 'react-router-dom'

type Mode = 'login' | 'register'

export default function LoginPage() {
  const { session, signIn, signUp } = useAuth()

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  if (session === undefined) return null
  // Already logged in: RequireAuth decides if they need a username.
  if (session) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (mode === 'register' && password !== repeat) {
      setError(es.auth.passwordsDiffer)
      return
    }

    setIsBusy(true)
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password)
        // On success the session changes and this page redirects by itself.
      } else {
        const { needsEmailConfirmation } = await signUp(email.trim(), password)
        if (needsEmailConfirmation) {
          setNotice(es.auth.checkEmail)
          setMode('login')
          setPassword('')
          setRepeat('')
        }
      }
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setIsBusy(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">
        {isLogin ? es.auth.loginTitle : es.auth.registerTitle}
      </h1>

      {notice && (
        <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
          {notice}
        </p>
      )}

      <Field label={es.auth.email} htmlFor="email">
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        label={es.auth.password}
        htmlFor="password"
        hint={isLogin ? undefined : es.auth.passwordHint}
      >
        <input
          id="password"
          type="password"
          required
          minLength={8}
          // These hints let password managers offer to save or fill the right thing.
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </Field>

      {!isLogin && (
        <Field label={es.auth.repeatPassword} htmlFor="repeat">
          <input
            id="repeat"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            className={inputClass}
          />
        </Field>
      )}

      {isLogin && (
        <Link
          to="/reset-password"
          className="block text-sm text-emerald-600 underline dark:text-emerald-400"
        >
          {es.auth.forgotPassword}
        </Link>
      )}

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
        {isBusy ? es.auth.busy : isLogin ? es.auth.submitLogin : es.auth.submitRegister}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(isLogin ? 'register' : 'login')
          setError(null)
          setNotice(null)
        }}
        className="w-full text-sm text-emerald-600 underline dark:text-emerald-400"
      >
        {isLogin ? es.auth.toRegister : es.auth.toLogin}
      </button>
    </form>
  )
}