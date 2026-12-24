import { eq, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { betisMatch, competition, season, team } from '@/db/schema'
import type { Database } from '@/db/types'

export type Summary = {
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
}

export type Group = 'Liga' | 'Copa' | 'Europa'
export type Coverage = { group: Group; from: string; to: string }

export const GROUPS: Group[] = ['Liga', 'Copa', 'Europa']

export const groupOf = (competitionId: string): Group => {
  if (competitionId === 'liga' || competitionId === 'segunda') return 'Liga'
  return competitionId === 'copa' ? 'Copa' : 'Europa'
}

export const home = alias(team, 'home')
export const away = alias(team, 'away')

const sum = (value: SQL) => sql<number>`coalesce(sum(${value}), 0)::int`
const countOf = (result: string) =>
  sql<number>`(count(*) filter (where ${betisMatch.result} = ${result}))::int`

export const summaryColumns = {
  played: sql<number>`count(${betisMatch.result})::int`,
  won: countOf('win'),
  drawn: countOf('draw'),
  lost: countOf('loss'),
  goalsFor: sum(sql`${betisMatch.goalsFor}`),
  goalsAgainst: sum(sql`${betisMatch.goalsAgainst}`),
}

export const rowColumns = {
  slug: betisMatch.slug,
  competitionId: betisMatch.competitionId,
  competition: competition.name,
  seasonId: betisMatch.seasonId,
  season: season.label,
  phase: betisMatch.phase,
  matchday: betisMatch.matchday,
  date: betisMatch.playedOn,
  home: { id: home.id, name: home.name },
  away: { id: away.id, name: away.name },
  homeGoals: betisMatch.homeGoals,
  awayGoals: betisMatch.awayGoals,
  homePens: betisMatch.homePens,
  awayPens: betisMatch.awayPens,
  neutral: betisMatch.neutral,
  atHome: betisMatch.atHome,
  result: betisMatch.result,
  wonShootout: betisMatch.wonShootout,
}

export const matchRows = (db: Database) =>
  db
    .select(rowColumns)
    .from(betisMatch)
    .innerJoin(competition, eq(competition.id, betisMatch.competitionId))
    .innerJoin(season, eq(season.id, betisMatch.seasonId))
    .innerJoin(home, eq(home.id, betisMatch.homeId))
    .innerJoin(away, eq(away.id, betisMatch.awayId))

export type MatchRow = Awaited<ReturnType<typeof matchRows>>[number]

export async function coverage(db: Database): Promise<Coverage[]> {
  const rows = await db
    .selectDistinct({ competitionId: betisMatch.competitionId, id: season.id, label: season.label })
    .from(betisMatch)
    .innerJoin(season, eq(season.id, betisMatch.seasonId))
    .orderBy(season.id)
  return GROUPS.flatMap((group) => {
    const labels = rows.filter((row) => groupOf(row.competitionId) === group).map((r) => r.label)
    return labels.length ? [{ group, from: labels[0], to: labels.at(-1)! }] : []
  })
}
