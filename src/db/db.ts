import Dexie, { type EntityTable } from 'dexie'
import { generatePieceCode } from '../lib/pieceCode'
import type {
  Option,
  Piece,
  SyncMeta,
  Tombstone,
  WeighIn,
} from '../features/pieces/types'

// We create the database and tell TypeScript which tables it has,
// so db.pieces.get(...) is fully typed.
export const db = new Dexie('curing-tracker') as Dexie & {
  pieces: EntityTable<Piece, 'id'>
  weighIns: EntityTable<WeighIn, 'id'>
  options: EntityTable<Option, 'id'>
  tombstones: EntityTable<Tombstone, 'id'>
  meta: EntityTable<SyncMeta, 'key'>
}

// The string after each table name lists the primary key first ("id"),
// then the fields we want to search or sort by quickly.
// Fields not listed here are still stored, just not indexed.
db.version(1).stores({
  pieces: 'id, status, updatedAt',
  weighIns: 'id, pieceId, date',
  options: 'id, kind',
})

// Version 2: human-readable labels.
db.version(2)
  .stores({
    // "&code" means: index it AND it must be unique.
    pieces: 'id, &code, status, updatedAt',
  })
  .upgrade(async (tx) => {
    // Runs once for users who already have pieces: give each one a code,
    // oldest first, so the numbering follows the real order.
    const pieces = await tx.table('pieces').toArray()
    pieces.sort((a, b) => a.createdAt.localeCompare(b.createdAt))

    const taken: string[] = []
    for (const piece of pieces) {
      const code = generatePieceCode(piece.type, taken)
      taken.push(code)
      await tx.table('pieces').update(piece.id, { code })
    }
  })

// Version 3: the "salt-nitrite" method was removed from the app.
// Pieces that used it become "other", and we keep the information
// in their detail text, so nothing is lost.
db.version(3)
  .stores({}) // same tables and indexes as version 2
  .upgrade(async (tx) => {
    await tx
      .table('pieces')
      .toCollection()
      .modify((piece) => {
        if (piece.curing?.method !== 'salt-nitrite') return
        piece.curing.method = 'other'
        const note = 'Método original: sal y salitre.'
        piece.curing.detail = piece.curing.detail
          ? `${note}\n${piece.curing.detail}`
          : note
      })
  })

// Version 4: preparation for sync.
//  * weighIns and options get "updatedAt" (indexed) so we can tell which
//    records changed.
//  * "tombstones" remembers what was deleted until the server knows.
//  * "meta" stores sync state.
db.version(4)
  .stores({
    weighIns: 'id, pieceId, date, updatedAt',
    options: 'id, kind, updatedAt',
    tombstones: 'id',
    meta: 'key',
  })
  .upgrade(async (tx) => {
    // Existing records have no updatedAt yet: stamp them with "now".
    const stamp = new Date().toISOString()
    await tx
      .table('weighIns')
      .toCollection()
      .modify((weighIn) => {
        if (!weighIn.updatedAt) weighIn.updatedAt = stamp
      })
    await tx
      .table('options')
      .toCollection()
      .modify((option) => {
        if (!option.updatedAt) option.updatedAt = stamp
      })
  })

// The "populate" event runs only once, when the database is first created.
// We use it to insert the default lists, so the app is usable immediately.
// (In Step 10B we will move this to run after the first sync, to avoid
// duplicated defaults on a second device.)
db.on('populate', (tx) => {
  const updatedAt = new Date().toISOString()
  const defaults: Option[] = [
    { id: crypto.randomUUID(), kind: 'pieceType', label: 'Bondiola', updatedAt },
    { id: crypto.randomUUID(), kind: 'pieceType', label: 'Lomito', updatedAt },
    { id: crypto.randomUUID(), kind: 'dryingType', label: 'Tradicional', updatedAt },
    { id: crypto.randomUUID(), kind: 'dryingType', label: 'Heladera', updatedAt },
  ]
  tx.table('options').bulkAdd(defaults)
})