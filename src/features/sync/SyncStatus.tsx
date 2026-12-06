import { es } from '../../i18n/es'
import { useSync, type SyncStatus as Status } from './useSync'

const DOT: Record<Status, string> = {
  idle: 'bg-emerald-500',
  syncing: 'animate-pulse bg-sky-500',
  offline: 'bg-stone-400',
  error: 'bg-red-500',
}

const LABEL: Record<Status, string> = {
  idle: es.sync.synced,
  syncing: es.sync.syncing,
  offline: es.sync.offline,
  error: es.sync.error,
}

export default function SyncStatus() {
  const { status, pending, syncNow } = useSync()

  return (
    // role="status" lets screen readers announce changes politely.
    <div
      role="status"
      className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400"
    >
      {/* The color is only decoration: the text always says the same thing. */}
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DOT[status]}`} />
      <span>
        {LABEL[status]}
        {pending > 0 && ` · ${es.sync.pending(pending)}`}
      </span>
      {status === 'error' && (
        <button onClick={() => void syncNow()} className="underline">
          {es.sync.retry}
        </button>
      )}
    </div>
  )
}