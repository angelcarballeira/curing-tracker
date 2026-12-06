import { db } from '../../db/db'
import { generatePieceCode } from '../../lib/pieceCode'
import { supabase } from '../../lib/supabase'
import { isUniqueViolation } from '../auth/authErrors'
import type { Tombstone } from '../pieces/types'
import {
  normalizeDate,
  optionFromRemote,
  optionToRemote,
  pieceFromRemote,
  pieceToRemote,
  weighInFromRemote,
  weighInToRemote,
  type RemoteOption,
  type RemotePiece,
  type RemoteWeighIn,
} from './mappers'

const PAGE_SIZE = 500 // rows per request when downloading
const CHUNK_SIZE = 100 // rows per request when uploading
// Each pull starts a little before the last cursor, in case two writes
// were confirmed by the server in a different order than they were made.
const OVERLAP_MS = 2 * 60 * 1000

// Keys of the "meta" table.
const META = {
  owner: 'ownerId', // which user this local database belongs to
  cursor: 'pullCursor', // newest server "synced_at" we have seen
  pushedAt: 'lastPushedAt', // device time of the last successful upload
} as const

const REMOTE_TABLE = { pieces: 'pieces', weighIns: 'weigh_ins' } as const

const DEFAULT_OPTIONS = [
  { kind: 'pieceType', label: 'Bondiola' },
  { kind: 'pieceType', label: 'Lomito' },
  { kind: 'dryingType', label: 'Tradicional' },
  { kind: 'dryingType', label: 'Heladera' },
] as const

const now = () => new Date().toISOString()

async function getMeta(key: string): Promise<string | undefined> {
  return (await db.meta.get(key))?.value
}

async function setMeta(key: string, value: string): Promise<void> {
  await db.meta.put({ key, value })
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = []
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size))
  return result
}

// ---- Ownership of the local database -------------------------------------

export async function clearLocalData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
  })
}

// A device database belongs to ONE user. If someone else logs in, the old
// data is wiped first, so two accounts never see each other's pieces.
async function ensureOwner(userId: string): Promise<void> {
  const owner = await getMeta(META.owner)
  if (owner === userId) return

  if (owner === undefined) {
    // First sync on this device. Whatever is stored locally was created
    // before accounts existed, so it now belongs to this user.
    await setMeta(META.owner, userId)
    return
  }

  await clearLocalData()
  await setMeta(META.owner, userId)
}

// New accounts start with a few piece types and drying types. This runs
// AFTER the first download, so a second device does not invent its own copies.
async function ensureDefaultOptions(): Promise<void> {
  if ((await db.options.count()) > 0) return
  const updatedAt = now()
  await db.options.bulkAdd(
    DEFAULT_OPTIONS.map((option) => ({
      id: crypto.randomUUID(),
      ...option,
      updatedAt,
    })),
  )
}

// ---- Pull: server -> device ------------------------------------------------

async function fetchChanged<T>(table: string, since: string | null): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase.from(table).select('*')
    // In the Supabase query builder, filters must come BEFORE order/range.
    if (since) query = query.gt('synced_at', since)
    const { data, error } = await query
      .order('synced_at')
      .order('id')
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data as T[]))
    if (data.length < PAGE_SIZE) return rows
  }
}

// Every "apply" function is idempotent: it writes only when the remote
// version is strictly newer. That is what makes the 2-minute overlap
// harmless, and what prevents sync loops.

async function applyOptions(rows: RemoteOption[]): Promise<void> {
  for (const row of rows) {
    if (row.deleted_at) {
      await db.options.delete(row.id)
      continue
    }
    const remote = optionFromRemote(row)

    // The same label created on two devices: keep the server's, drop ours.
    // (Pieces store the type as text, so nothing points to the dropped id.)
    const duplicates = await db.options
      .where('kind')
      .equals(remote.kind)
      .filter(
        (option) =>
          option.id !== remote.id &&
          option.label.toLowerCase() === remote.label.toLowerCase(),
      )
      .primaryKeys()
    await db.options.bulkDelete(duplicates)

    const local = await db.options.get(remote.id)
    if (!local || remote.updatedAt > local.updatedAt) await db.options.put(remote)
  }
}

async function applyPieces(rows: RemotePiece[]): Promise<void> {
  const remoteCodes = rows.filter((row) => !row.deleted_at).map((row) => row.code)

  for (const row of rows) {
    if (row.deleted_at) {
      // Deleted on another device: remove it here WITHOUT creating a
      // tombstone, because the server already knows.
      await db.weighIns.where('pieceId').equals(row.id).delete()
      await db.pieces.delete(row.id)
      await db.tombstones.delete(row.id)
      continue
    }

    // We deleted it here and the server does not know yet: delete wins.
    if (await db.tombstones.get(row.id)) continue

    const remote = pieceFromRemote(row)
    const local = await db.pieces.get(remote.id)
    if (local && remote.updatedAt <= local.updatedAt) continue

    // Labels are unique on this device. If ANOTHER local piece already uses
    // this label, that piece is the one the server has not seen yet,
    // so it is the one that gets a new label (and will be uploaded).
    const clash = await db.pieces.where('code').equals(remote.code).first()
    if (clash && clash.id !== remote.id) {
      const taken = (await db.pieces.toArray()).map((piece) => piece.code)
      await db.pieces.update(clash.id, {
        code: generatePieceCode(clash.type, [...taken, ...remoteCodes]),
        updatedAt: now(),
      })
    }

    await db.pieces.put(remote)
  }
}

async function applyWeighIns(rows: RemoteWeighIn[]): Promise<void> {
  for (const row of rows) {
    if (row.deleted_at) {
      await db.weighIns.delete(row.id)
      continue
    }
    if (await db.tombstones.get(row.id)) continue

    const remote = weighInFromRemote(row)
    // Its piece was deleted (or never existed here): nothing to attach it to.
    if (!(await db.pieces.get(remote.pieceId))) continue

    const local = await db.weighIns.get(remote.id)
    if (!local || remote.updatedAt > local.updatedAt) await db.weighIns.put(remote)
  }
}

async function pull(): Promise<void> {
  const storedCursor = await getMeta(META.cursor)
  const since = storedCursor
    ? new Date(Date.parse(storedCursor) - OVERLAP_MS).toISOString()
    : null

  // Network first, OUTSIDE the transaction: a Dexie transaction must not
  // wait for anything that is not a Dexie operation.
  const [pieces, weighIns, options] = await Promise.all([
    fetchChanged<RemotePiece>('pieces', since),
    fetchChanged<RemoteWeighIn>('weigh_ins', since),
    fetchChanged<RemoteOption>('options', since),
  ])

  // Then everything is applied in ONE transaction: all or nothing.
  await db.transaction(
    'rw',
    [db.pieces, db.weighIns, db.options, db.tombstones, db.meta],
    async () => {
      await applyOptions(options)
      await applyPieces(pieces) // pieces before weigh-ins, which belong to them
      await applyWeighIns(weighIns)

      const newest = [...pieces, ...weighIns, ...options].reduce(
        (max, row) => Math.max(max, Date.parse(normalizeDate(row.synced_at))),
        0,
      )
      if (newest > 0) {
        const previous = storedCursor ? Date.parse(storedCursor) : 0
        await setMeta(META.cursor, new Date(Math.max(newest, previous)).toISOString())
      }
    },
  )
}

// ---- Push: device -> server --------------------------------------------------

async function pushTombstones(): Promise<void> {
  const tombstones = await db.tombstones.toArray()

  // deletePiece() gives a piece and its weigh-ins the same timestamp,
  // so grouping by (table, time) turns them into very few requests.
  const groups = new Map<string, Tombstone[]>()
  for (const tombstone of tombstones) {
    const key = `${tombstone.table}|${tombstone.deletedAt}`
    groups.set(key, [...(groups.get(key) ?? []), tombstone])
  }

  for (const group of groups.values()) {
    const { table, deletedAt } = group[0]
    for (const ids of chunk(group.map((t) => t.id), CHUNK_SIZE)) {
      const { error } = await supabase
        .from(REMOTE_TABLE[table])
        .update({ deleted_at: deletedAt, updated_at: deletedAt })
        .in('id', ids)
      if (error) throw error
    }
    // Only now that the server knows, forget the tombstones we sent.
    await db.tombstones.bulkDelete(group.map((t) => t.id))
  }
}

async function upsert(table: string, rows: object[]): Promise<void> {
  for (const part of chunk(rows, CHUNK_SIZE)) {
    const { error } = await supabase.from(table).upsert(part)
    if (error) throw error
  }
}

async function push(): Promise<void> {
  // We read the clock BEFORE looking for changes. An edit made while the
  // upload is running has a later updatedAt, so it is picked up next time.
  const startedAt = now()
  const since = (await getMeta(META.pushedAt)) ?? ''

  // Deletions first: they may free a label that a new piece wants to use.
  await pushTombstones()

  const [pieces, weighIns, options] = await Promise.all([
    db.pieces.where('updatedAt').above(since).toArray(),
    db.weighIns.where('updatedAt').above(since).toArray(),
    db.options.where('updatedAt').above(since).toArray(),
  ])

  // Pieces before weigh-ins, because weigh-ins point to pieces.
  await upsert('pieces', pieces.map(pieceToRemote))
  await upsert('weigh_ins', weighIns.map(weighInToRemote))
  await upsert('options', options.map(optionToRemote))

  await setMeta(META.pushedAt, startedAt)
}

// ---- Public API --------------------------------------------------------------

async function doSync(userId: string): Promise<void> {
  await ensureOwner(userId)

  for (let attempt = 1; ; attempt++) {
    try {
      await pull()
      await ensureDefaultOptions()
      await push()
      return
    } catch (error) {
      // "Unique violation": another device uploaded a label or option between
      // our download and our upload. One more round resolves it, because the
      // download now brings that data and the conflict rules rename ours.
      if (attempt < 2 && isUniqueViolation(error)) continue
      throw error
    }
  }
}

// Two syncs at the same time would fight each other, so callers share
// the one that is already running.
let inFlight: Promise<void> | null = null

export function runSync(userId: string): Promise<void> {
  if (!inFlight) {
    inFlight = doSync(userId).finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

// How many local changes has the server not heard about yet?
export async function countPending(): Promise<number> {
  const since = (await getMeta(META.pushedAt)) ?? ''
  const counts = await Promise.all([
    db.tombstones.count(),
    db.pieces.where('updatedAt').above(since).count(),
    db.weighIns.where('updatedAt').above(since).count(),
    db.options.where('updatedAt').above(since).count(),
  ])
  return counts.reduce((total, n) => total + n, 0)
}