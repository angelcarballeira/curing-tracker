import { createContext, useContext } from 'react'

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error'

export interface SyncState {
  status: SyncStatus
  lastSyncedAt: Date | null
  pending: number // local changes the server has not received yet
  syncNow: () => Promise<void>
  // Syncs, warns if something would be lost, signs out and wipes this device.
  signOutSafely: () => Promise<void>
}

export const SyncContext = createContext<SyncState | null>(null)

export function useSync(): SyncState {
  const context = useContext(SyncContext)
  if (!context) throw new Error('useSync must be used inside <SyncProvider>')
  return context
}