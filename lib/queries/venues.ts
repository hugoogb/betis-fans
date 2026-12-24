import { and, eq } from 'drizzle-orm'
import { betisMatch } from '@/db/schema'
import type { Database } from '@/db/types'
import { matchRows, summaryColumns, type MatchRow, type Summary } from './common'

export type Crowd = MatchRow & { attendance: number }

export async function homeAt(
  db: Database,
  venueId: string,
): Promise<{ summary: Summary; crowds: Crowd[] }> {
  const here = and(
    eq(betisMatch.venueId, venueId),
    eq(betisMatch.atHome, true),
    eq(betisMatch.neutral, false),
  )
  const [[summary], rows, crowds] = await Promise.all([
    db.select(summaryColumns).from(betisMatch).where(here),
    matchRows(db).where(here).orderBy(betisMatch.playedOn),
    db
      .select({ slug: betisMatch.slug, attendance: betisMatch.attendance })
      .from(betisMatch)
      .where(here),
  ])
  const bySlug = new Map(crowds.map((row) => [row.slug, row.attendance]))
  return {
    summary,
    crowds: rows.flatMap((row) => {
      const attendance = bySlug.get(row.slug)
      return attendance ? [{ ...row, attendance }] : []
    }),
  }
}
