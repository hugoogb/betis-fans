import { and, eq, exists, sql } from 'drizzle-orm'
import { betisMatch, season as seasonTable, standing, team } from '@/db/schema'
import type { Database } from '@/db/types'
import {
  byRound,
  coverage,
  groupOf,
  groupRank,
  matchRows,
  summaryColumns,
  type Group,
  type MatchRow,
  type Summary,
} from './common'

type Season = { id: number; label: string }
export type League = { competitionId: string; position: number; points: number }
export type LeagueSeason = Season & { league: League }
export type SeasonRow = Season & { league: League | null }
export type TableRow = Summary & { teamId: string; name: string; position: number; points: number }
export const lastSeasonWithTwoPoints = 1994

// Segunda se jugó por grupos estos años (Wikipedia): el puesto es el del grupo del Betis.
const POR_GRUPOS = [1928, 1940, 1941, 1954, 1955, 1956, 1957, 1966]

export const category = ({ id, league }: LeagueSeason) => {
  if (league.competitionId === 'liga') return 'Primera'
  return POR_GRUPOS.includes(id) ? 'su grupo de Segunda' : 'Segunda'
}

export type SeasonDetail = {
  row: SeasonRow
  summary: Summary
  table: TableRow[]
  // Primero la liga y después las copas, cada una por rondas.
  matches: MatchRow[]
  missing: Group[]
}

// Temporadas con algún partido del Betis; en algunas no hay más que Copa.
const seasonRows = (db: Database) =>
  db
    .select({
      id: seasonTable.id,
      label: seasonTable.label,
      league: {
        competitionId: standing.competitionId,
        position: standing.position,
        points: standing.points,
      },
    })
    .from(seasonTable)
    .leftJoin(standing, and(eq(standing.seasonId, seasonTable.id), eq(standing.teamId, 'betis')))
    .$dynamic()

const played = (db: Database) =>
  exists(
    db
      .select({ one: sql`1` })
      .from(betisMatch)
      .where(eq(betisMatch.seasonId, seasonTable.id)),
  )

export const seasons = (db: Database): Promise<SeasonRow[]> =>
  seasonRows(db).where(played(db)).orderBy(seasonTable.id)

export const withLeague = (rows: SeasonRow[]): LeagueSeason[] =>
  rows.flatMap(({ league, ...row }) => (league ? [{ ...row, league }] : []))

export async function season(db: Database, label: string): Promise<SeasonDetail | null> {
  const [row] = await seasonRows(db).where(and(eq(seasonTable.label, label), played(db)))
  if (!row) return null

  const [[summary], table, matches, covered] = await Promise.all([
    db.select(summaryColumns).from(betisMatch).where(eq(betisMatch.seasonId, row.id)),
    row.league
      ? db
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
          .where(
            and(
              eq(standing.seasonId, row.id),
              eq(standing.competitionId, row.league.competitionId),
            ),
          )
          .orderBy(standing.position)
      : [],
    matchRows(db)
      .where(eq(betisMatch.seasonId, row.id))
      .orderBy(betisMatch.competitionId, ...byRound),
    coverage(db),
  ])
  const present = new Set(matches.map((m) => groupOf(m.competitionId)))
  // Europa está completa hasta donde llega el archivo: si falta antes, es que no la jugó.
  const europe = covered.find(({ group }) => group === 'Europa')
  const expected: Group[] = [
    'Liga',
    'Copa',
    ...(europe && label > europe.to ? ['Europa' as const] : []),
  ]
  return {
    row,
    summary,
    table,
    matches: matches.toSorted((a, b) => groupRank(a.competitionId) - groupRank(b.competitionId)),
    missing: expected.filter((group) => !present.has(group)),
  }
}
