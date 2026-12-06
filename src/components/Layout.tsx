import { Link, Outlet } from 'react-router-dom'
import { es } from '../i18n/es'
import { useTheme } from '../features/settings/useTheme'
import { useAuth } from '../features/auth/useAuth'
import WelcomeBanner from '../features/auth/WelcomeBanner'
import SyncStatus from '../features/sync/SyncStatus'
import { useSync } from '../features/sync/useSync'

export default function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { profile } = useAuth()
  const { signOutSafely } = useSync()

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-900 dark:text-stone-100">
      <header className="border-b border-stone-200 dark:border-stone-700">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-lg font-semibold">
              {es.appName}
            </Link>
            <div className="flex items-center gap-1">
              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? es.theme.toLight : es.theme.toDark}
                className="rounded-lg px-3 py-2 text-xl hover:bg-stone-200 dark:hover:bg-stone-800"
              >
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
              {/* Only shown when someone is fully logged in. */}
              {profile && (
                <button
                  onClick={() => void signOutSafely()}
                  className="rounded-lg px-3 py-2 text-sm hover:bg-stone-200 dark:hover:bg-stone-800"
                >
                  {es.auth.logout}
                </button>
              )}
            </div>
          </div>
          {profile && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <WelcomeBanner username={profile.username} />
              <SyncStatus />
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}