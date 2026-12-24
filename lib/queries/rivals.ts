import { and, desc, eq, sql } from 'drizzle-orm'
import { betisMatch, competition, team } from '@/db/schema'
import type { Database } from '@/db/types'
import { matchRows, summaryColumns, type MatchRow, type Summary } from './common'

export type RivalRow = Summary & { id: string; name: string }
export type RivalDetail = {
  id: string
  name: string
  total: Summary
  home: Summary
  away: Summary
  byCompetition: (Summary & { name: string })[]
  biggestWin: MatchRow | null
  heaviestDefeat: MatchRow | null
  matches: MatchRow[]
}

export const rivals = (db: Database): Promise<RivalRow[]> =>
  db
    .select({ id: team.id, name: team.name, ...summaryColumns })
    .from(betisMatch)
    .innerJoin(team, eq(team.id, betisMatch.rivalId))
    .groupBy(team.id, team.name)
    .orderBy(desc(sql`${team.id} = 'sevilla'`), desc(sql`count(*)`), team.name)

export async function rival(db: Database, id: string): Promise<RivalDetail | null> {
  const against = eq(betisMatch.rivalId, id)
  const matches = await matchRows(db)
    .where(against)
    .orderBy(desc(betisMatch.playedOn), betisMatch.slug)
  if (!matches.length) return null

  const at = (atHome: boolean) =>
    db
      .select(summaryColumns)
      .from(betisMatch)
      .where(and(against, eq(betisMatch.neutral, false), eq(betisMatch.atHome, atHome)))
  const [[total], [home], [away], byCompetition] = await Promise.all([
    db.select(summaryColumns).from(betisMatch).where(against),
    at(true),
    at(false),
    db
      .select({ name: competition.name, ...summaryColumns })
      .from(betisMatch)
      .innerJoin(competition, eq(competition.id, betisMatch.competitionId))
      .where(against)
      .groupBy(competition.id, competition.name)
      .orderBy(desc(sql`count(*)`), competition.name),
  ])

  // Más diferencia, luego más goles del ganador y luego el más reciente (ya vienen así).
  const extreme = (result: 'win' | 'loss') =>
    matches
      .filter((m) => m.result === result)
      .map((row) => ({
        row,
        high: Math.max(row.homeGoals!, row.awayGoals!),
        low: Math.min(row.homeGoals!, row.awayGoals!),
      }))
      .sort((a, b) => b.high - b.low - (a.high - a.low) || b.high - a.high)[0]?.row ?? null

  const { name } = [matches[0].home, matches[0].away].find((side) => side.id === id)!
  return {
    id,
    name,
    total,
    home,
    away,
    byCompetition,
    biggestWin: extreme('win'),
    heaviestDefeat: extreme('loss'),
    matches,
  }
}
