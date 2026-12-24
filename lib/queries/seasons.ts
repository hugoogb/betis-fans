import { and, eq } from 'drizzle-orm'
import { betisMatch, season as seasonTable, standing, team } from '@/db/schema'
import type { Database } from '@/db/types'
import {
  GROUPS,
  groupOf,
  matchRows,
  summaryColumns,
  type Group,
  type MatchRow,
  type Summary,
} from './common'

export type SeasonRow = {
  id: number
  label: string
  competitionId: string
  position: number
  points: number
  played: number
}
export type TableRow = Summary & { teamId: string; name: string; position: number; points: number }
export type SeasonDetail = {
  row: SeasonRow
  summary: Summary
  table: TableRow[]
  matches: MatchRow[]
  missing: Group[]
}

const seasonRows = (db: Database) =>
  db
    .select({
      id: seasonTable.id,
      label: seasonTable.label,
      competitionId: standing.competitionId,
      position: standing.position,
      points: standing.points,
      played: standing.played,
    })
    .from(standing)
    .innerJoin(seasonTable, eq(seasonTable.id, standing.seasonId))

export const seasons = (db: Database): Promise<SeasonRow[]> =>
  seasonRows(db).where(eq(standing.teamId, 'betis')).orderBy(seasonTable.id)

export async function season(db: Database, label: string): Promise<SeasonDetail | null> {
  const [row] = await seasonRows(db).where(
    and(eq(standing.teamId, 'betis'), eq(seasonTable.label, label)),
  )
  if (!row) return null

  const [[summary], table, matches] = await Promise.all([
    db.select(summaryColumns).from(betisMatch).where(eq(betisMatch.seasonId, row.id)),
    db
      .select({
        teamId: standing.teamId,
        name: team.name,
        position: standing.position,
        points: standing.points,
        played: standing.played,
        won: standing.won,
        drawn: standing.drawn,
        lost: standing.lost,
        goalsFor: standing.goalsFor,
        goalsAgainst: standing.goalsAgainst,
      })
      .from(standing)
      .innerJoin(team, eq(team.id, standing.teamId))
      .where(and(eq(standing.seasonId, row.id), eq(standing.competitionId, row.competitionId)))
      .orderBy(standing.position),
    matchRows(db)
      .where(eq(betisMatch.seasonId, row.id))
      .orderBy(betisMatch.playedOn, betisMatch.slug),
  ])
  const present = new Set(matches.map((m) => groupOf(m.competitionId)))
  return { row, summary, table, matches, missing: GROUPS.filter((group) => !present.has(group)) }
}
