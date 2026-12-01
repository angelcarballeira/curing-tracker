// The lifecycle of a piece: it cures first, then dries, then it is ready to eat.
export type PieceStatus = 'curing' | 'drying' | 'ready'

// Curing methods are a fixed list because the time calculation depends on them.
// "other" lets the user describe anything else in free text (curingDetail).
export type CuringMethod =
  | 'dry-salt'
  | 'salt-sugar'
  | 'equilibrium'
  | 'brine'
  | 'other'

export interface Piece {
  id: string
  code: string // human-readable label, e.g. "BON-001". Editable, unique.
  type: string // "Bondiola", "Lomito", or any custom type
  initialWeightG: number
  thicknessCm?: number // optional, but the best input for estimating curing time

  status: PieceStatus

  curing: {
    startDate: string
    method: CuringMethod
    detail?: string // how it went: ratios, extra ingredients, etc.
    estimatedHours: number // editable by the user
  }

  // Only exists once the piece moves to the drying stage.
  drying?: {
    startDate: string
    type: string // "Tradicional", "Heladera", or a custom type
    seasoning?: string // spices added when drying started
    targetLossPct?: number // e.g. 35 means "ready at 35% weight loss"
  }

  notes?: string
  rating?: number // 1 to 5, filled in when the piece is ready
  createdAt: string
  updatedAt: string
}

// One measurement of the piece during drying.
export interface WeighIn {
  id: string
  pieceId: string // links this weigh-in to its piece
  date: string
  weightG: number
  temperatureC?: number // optional
  humidityPct?: number // optional
  updatedAt: string // needed by sync: "newest edit wins"
}

// Entries for the user-editable lists (piece types, drying types).
export type OptionKind = 'pieceType' | 'dryingType'

export interface Option {
  id: string
  kind: OptionKind
  label: string
  updatedAt: string // needed by sync
}

// Sync bookkeeping ------------------------------------------------------

// "This record was deleted here at this time." Sync sends it to the server
// and then removes it. The local row itself is really deleted.
export interface Tombstone {
  id: string // id of the deleted record
  table: 'pieces' | 'weighIns'
  deletedAt: string
}

// Small key-value store for sync state, e.g. who owns this local database
// and when the last sync happened.
export interface SyncMeta {
  key: string
  value: string
}

// When creating a record, the app generates id and timestamps itself,
// so the forms should not have to provide them.
// The code is optional: if missing, the repository generates it.
export type NewPiece = Omit<Piece, 'id' | 'code' | 'createdAt' | 'updatedAt'> & {
  code?: string
}
export type NewWeighIn = Omit<WeighIn, 'id' | 'updatedAt'>