import { db } from '../../db/db'
import { generatePieceCode } from '../../lib/pieceCode'
import type { NewPiece, NewWeighIn, OptionKind, Piece } from './types'

const now = () => new Date().toISOString()

// ---- Labels -----------------------------------------------------------

export async function getAllCodes(): Promise<string[]> {
  return (await db.pieces.toArray()).map((piece) => piece.code)
}

// Is this label used by another piece? "exceptId" lets a piece keep its own.
export async function isCodeTaken(
  code: string,
  exceptId?: string,
): Promise<boolean> {
  const found = await db.pieces.where('code').equals(code).first()
  return found !== undefined && found.id !== exceptId
}

// ---- Pieces -----------------------------------------------------------

export async function createPiece(data: NewPiece): Promise<string> {
  const id = crypto.randomUUID()
  // The transaction makes "read the codes" and "save the piece" one step,
  // so a code can't be taken by someone else in between.
  await db.transaction('rw', db.pieces, async () => {
    const code =
      data.code?.trim().toUpperCase() ||
      generatePieceCode(data.type, await getAllCodes())
    await db.pieces.add({ ...data, code, id, createdAt: now(), updatedAt: now() })
  })
  return id
}

// Partial<> means we can send only the fields that changed.
export async function updatePiece(
  id: string,
  changes: Partial<Omit<Piece, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.pieces.update(id, { ...changes, updatedAt: now() })
}

// Moves a piece from curing to drying and stores the drying details.
// NonNullable<...> removes "undefined" from the optional drying type.
export async function startDrying(
  id: string,
  drying: NonNullable<Piece['drying']>,
): Promise<void> {
  await updatePiece(id, { status: 'drying', drying })
}

export async function markReady(id: string): Promise<void> {
  await updatePiece(id, { status: 'ready' })
}

// One transaction: the piece, its weigh-ins and their tombstones are
// all saved or none of them are, so we never leave orphans or lose a
// deletion that the server still has to hear about.
export async function deletePiece(id: string): Promise<void> {
  await db.transaction(
    'rw',
    db.pieces,
    db.weighIns,
    db.tombstones,
    async () => {
      const weighInIds = await db.weighIns
        .where('pieceId')
        .equals(id)
        .primaryKeys()
      const deletedAt = now()

      await db.tombstones.bulkPut([
        { id, table: 'pieces' as const, deletedAt },
        ...weighInIds.map((weighInId) => ({
          id: weighInId,
          table: 'weighIns' as const,
          deletedAt,
        })),
      ])
      await db.weighIns.bulkDelete(weighInIds)
      await db.pieces.delete(id)
    },
  )
}

// ---- Weigh-ins --------------------------------------------------------

export async function addWeighIn(data: NewWeighIn): Promise<void> {
  await db.weighIns.add({ ...data, id: crypto.randomUUID(), updatedAt: now() })
}

export async function deleteWeighIn(id: string): Promise<void> {
  await db.transaction('rw', db.weighIns, db.tombstones, async () => {
    await db.tombstones.put({ id, table: 'weighIns', deletedAt: now() })
    await db.weighIns.delete(id)
  })
}

// ---- Editable lists ---------------------------------------------------

export async function addOption(
  kind: OptionKind,
  label: string,
): Promise<void> {
  await db.options.add({
    id: crypto.randomUUID(),
    kind,
    label: label.trim(),
    updatedAt: now(),
  })
}