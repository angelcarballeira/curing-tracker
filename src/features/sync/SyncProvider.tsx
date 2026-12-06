import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Table } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { es } from '../../i18n/es'
import { useAuth } from '../auth/useAuth'
import { clearLocalData, countPending, runSync } from './syncEngine'
import { SyncContext, type SyncState, type SyncStatus } from './useSync'

const DEBOUNCE_MS = 3000 // wait a moment after a change, so several quick edits go together

export default function SyncProvider({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth()
  const userId = session?.user.id

  const [status, setStatus] = useState<SyncStatus>('idle')
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const running = useRef(false)
  const queued = useRef(false) // a change arrived while a sync was running
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Re-counts by itself whenever the local tables change.
  const pending = useLiveQuery(countPending, [], 0)

  const syncNow = useCallback(async () => {
    if (!userId) return
    if (running.current) {
      queued.current = true // run once more when the current one finishes
      return
    }
    running.current = true
    try {
      do {
        queued.current = false
        if (!navigator.onLine) {
          setStatus('offline')
          break
        }
        setStatus('syncing')
        try {
          await runSync(userId)
          setStatus('idle')
          setLastSyncedAt(new Date())
        } catch (error) {
          console.error('Sync failed', error)
          setStatus(navigator.onLine ? 'error' : 'offline')
          break
        }
      } while (queued.current)
    } finally {
      running.current = false
    }
  }, [userId])

  const scheduleSync = useCallback(
    (delay: number) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void syncNow(), delay)
    },
    [syncNow],
  )

  useEffect(() => {
    if (!userId) return

    scheduleSync(0) // first sync when the user is known

    const onLocalChange = () => scheduleSync(DEBOUNCE_MS)
    const onOnline = () => scheduleSync(0)
    const onOffline = () => setStatus('offline')
    const onVisible = () => {
      if (document.visibilityState === 'visible') scheduleSync(0)
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisible)

    // Dexie hooks run on every write to a table. Deleting needs no hook of
    // its own: it always creates a tombstone, which does trigger one.
    const watched: Table[] = [db.pieces, db.weighIns, db.options]
    for (const table of watched) {
      table.hook('creating', onLocalChange)
      table.hook('updating', onLocalChange)
    }
    db.tombstones.hook('creating', onLocalChange)

    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
      for (const table of watched) {
        table.hook('creating').unsubscribe(onLocalChange)
        table.hook('updating').unsubscribe(onLocalChange)
      }
      db.tombstones.hook('creating').unsubscribe(onLocalChange)
    }
  }, [userId, scheduleSync])

  const signOutSafely = useCallback(async () => {
    if (userId && navigator.onLine) {
      try {
        await runSync(userId) // last chance to upload everything
      } catch {
        // If it failed, the pending count below tells the user.
      }
    }
    const remaining = await countPending()
    if (remaining > 0 && !window.confirm(es.sync.confirmLogout(remaining))) return

    await signOut()
    await clearLocalData() // the next person to log in here starts clean
  }, [userId, signOut])

  const value = useMemo<SyncState>(
    () => ({ status, lastSyncedAt, pending, syncNow, signOutSafely }),
    [status, lastSyncedAt, pending, syncNow, signOutSafely],
  )

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>
}