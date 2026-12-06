import type { Option, Piece, WeighIn } from '../pieces/types'

// ---- Remote row shapes (what Supabase returns) -------------------------

export interface RemotePiece {
  id: string
  code: string
  type: string
  initial_weight_g: number
  thickness_cm: number | null
  status: Piece['status']
  curing: Piece['curing']
  drying: Piece['drying'] | null
  notes: string | null
  rating: number | null
  created_at: string
  updated_at: string
  deleted_at: string | null
  synced_at: string
}

export interface RemoteWeighIn {
  id: string
  piece_id: string
  measured_at: string
  weight_g: number
  temperature_c: number | null
  humidity_pct: number | null
  updated_at: string
  deleted_at: string | null
  synced_at: string
}

export interface RemoteOption {
  id: string
  kind: Option['kind']
  label: string
  updated_at: string
  deleted_at: string | null
  synced_at: string
}

// Postgres returns "2026-11-30T12:00:00.123456+00:00". Our local dates look
// like "2026-11-30T12:00:00.123Z". To compare dates as plain strings we
// need ONE format, so every remote date is normalized on the way in.
// The regex cuts the fraction to 3 digits because some browsers
// do not parse microseconds.
export function normalizeDate(value: string): string {
  return new Date(value.replace(/(\.\d{3})\d+/, '$1')).toISOString()
}

// ---- Local -> remote ---------------------------------------------------
// Optional values are sent as null (never left out), because an upsert that
// omits a column keeps the old value, and we need "cleared" to travel too.
// user_id, deleted_at and synced_at are not sent: the server handles them.

export function pieceToRemote(piece: Piece) {
  return {
    id: piece.id,
    code: piece.code,
    type: piece.type,
    initial_weight_g: piece.initialWeightG,
    thickness_cm: piece.thicknessCm ?? null,
    status: piece.status,
    curing: piece.curing,
    drying: piece.drying ?? null,
    notes: piece.notes ?? null,
    rating: piece.rating ?? null,
    created_at: piece.createdAt,
    updated_at: piece.updatedAt,
  }
}

export function weighInToRemote(weighIn: WeighIn) {
  return {
    id: weighIn.id,
    piece_id: weighIn.pieceId,
    measured_at: weighIn.date,
    weight_g: weighIn.weightG,
    temperature_c: weighIn.temperatureC ?? null,
    humidity_pct: weighIn.humidityPct ?? null,
    updated_at: weighIn.updatedAt,
  }
}

export function optionToRemote(option: Option) {
  return {
    id: option.id,
    kind: option.kind,
    label: option.label,
    updated_at: option.updatedAt,
  }
}

// ---- Remote -> local ---------------------------------------------------

export function pieceFromRemote(row: RemotePiece): Piece {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    initialWeightG: row.initial_weight_g,
    thicknessCm: row.thickness_cm ?? undefined,
    status: row.status,
    curing: row.curing,
    drying: row.drying ?? undefined,
    notes: row.notes ?? undefined,
    rating: row.rating ?? undefined,
    createdAt: normalizeDate(row.created_at),
    updatedAt: normalizeDate(row.updated_at),
  }
}

export function weighInFromRemote(row: RemoteWeighIn): WeighIn {
  return {
    id: row.id,
    pieceId: row.piece_id,
    date: normalizeDate(row.measured_at),
    weightG: row.weight_g,
    temperatureC: row.temperature_c ?? undefined,
    humidityPct: row.humidity_pct ?? undefined,
    updatedAt: normalizeDate(row.updated_at),
  }
}

export function optionFromRemote(row: RemoteOption): Option {
  return {
    id: row.id,
    kind: row.kind,
    label: row.label,
    updatedAt: normalizeDate(row.updated_at),
  }
}