import { desc, isNotNull } from 'drizzle-orm'
import { betisMatch } from '@/db/schema'
import type { Database } from '@/db/types'
import { matchRows, type MatchRow } from './common'

const MAX = 3
const YEAR = 366

// Posición del día en un año bisiesto, para comparar días de años distintos.
const dayOfYear = (date: string) => Date.parse(`2024-${date.slice(5)}T00:00:00Z`) / 86_400_000

export async function aniversarios(
  db: Database,
  today: string,
): Promise<{ exact: boolean; rows: MatchRow[] }> {
  const rows = await matchRows(db)
    .where(isNotNull(betisMatch.playedOn))
    .orderBy(desc(betisMatch.playedOn))
  const distance = (row: MatchRow) => {
    const days = Math.abs(dayOfYear(row.date!) - dayOfYear(today))
    return Math.min(days, YEAR - days)
  }
  const nearest = Math.min(...rows.map(distance))
  const first = rows.find((row) => distance(row) === nearest)
  return {
    exact: nearest === 0,
    rows: rows.filter((row) => row.date!.slice(5) === first?.date!.slice(5)).slice(0, MAX),
  }
}
