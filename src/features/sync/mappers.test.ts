import { describe, expect, it } from 'vitest'
import type { Piece, WeighIn } from '../pieces/types'
import {
  normalizeDate,
  pieceFromRemote,
  pieceToRemote,
  weighInFromRemote,
  weighInToRemote,
} from './mappers'

const serverFields = { deleted_at: null, synced_at: '2026-11-30T12:00:00+00:00' }

describe('normalizeDate', () => {
  it('turns Postgres timestamps into our ISO format', () => {
    expect(normalizeDate('2026-11-30T12:00:00.123456+00:00')).toBe(
      '2026-11-30T12:00:00.123Z',
    )
  })
})

describe('piece mapping', () => {
  it('round-trips a full piece', () => {
    const piece: Piece = {
      id: 'p1',
      code: 'BON-001',
      type: 'Bondiola',
      initialWeightG: 1500,
      thicknessCm: 5,
      status: 'drying',
      curing: { startDate: '2026-11-01T10:00:00.000Z', method: 'equilibrium', estimatedHours: 468 },
      drying: { startDate: '2026-11-20T10:00:00.000Z', type: 'Tradicional', targetLossPct: 35 },
      notes: 'good one',
      rating: 4,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-20T10:00:00.000Z',
    }
    expect(pieceFromRemote({ ...pieceToRemote(piece), ...serverFields })).toEqual(piece)
  })

  it('sends missing optional values as null and reads them back as undefined', () => {
    const piece: Piece = {
      id: 'p2',
      code: 'LOM-001',
      type: 'Lomito',
      initialWeightG: 1000,
      status: 'curing',
      curing: { startDate: '2026-11-01T10:00:00.000Z', method: 'brine', estimatedHours: 48 },
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
    }
    const remote = pieceToRemote(piece)
    expect(remote.thickness_cm).toBeNull()
    expect(remote.drying).toBeNull()
    expect(pieceFromRemote({ ...remote, ...serverFields }).thicknessCm).toBeUndefined()
  })
})

describe('weigh-in mapping', () => {
  it('round-trips a weigh-in', () => {
    const weighIn: WeighIn = {
      id: 'w1',
      pieceId: 'p1',
      date: '2026-11-25T08:00:00.000Z',
      weightG: 880,
      temperatureC: 13.5,
      updatedAt: '2026-11-25T08:00:00.000Z',
    }
    expect(weighInFromRemote({ ...weighInToRemote(weighIn), ...serverFields })).toEqual(weighIn)
  })
})