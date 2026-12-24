import { desc, eq, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { betisMatch, competition, season, team } from '@/db/schema'
import type { Database } from '@/db/types'
import { PHASES } from '@/import/phases'

export type Summary = {
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
}

export type Group = 'Liga' | 'Copa' | 'Europa' | 'Copa de la Liga' | 'Supercopa'
export type Coverage = { group: Group; from: string; to: string }

const GROUPS: Group[] = ['Liga', 'Copa', 'Europa', 'Copa de la Liga', 'Supercopa']

const SPANISH: Record<string, Group> = {
  liga: 'Liga',
  segunda: 'Liga',
  copa: 'Copa',
  'copa-liga': 'Copa de la Liga',
  supercopa: 'Supercopa',
}

export const groupOf = (competitionId: string): Group => SPANISH[competitionId] ?? 'Europa'

// Para ordenar: primero la liga y al final los torneos cortos.
export const groupRank = (competitionId: string) => GROUPS.indexOf(groupOf(competitionId))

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

const phaseRank = sql`array_position(ARRAY[${sql.join(
  PHASES.map((phase) => sql`${phase}`),
  sql`, `,
)}]::text[], ${betisMatch.phase})`

const undated = sql`${betisMatch.playedOn} IS NULL`

// Sin fecha no se sabe el orden de juego: esos partidos cierran su temporada, por rival.
export const newestFirst = [
  desc(betisMatch.seasonId),
  undated,
  desc(betisMatch.playedOn),
  betisMatch.competitionId,
  desc(phaseRank),
  betisMatch.rivalId,
  desc(betisMatch.atHome),
]

// Dentro de una competición, las rondas van en orden aunque falte alguna fecha.
export const byRound = [
  phaseRank,
  undated,
  betisMatch.playedOn,
  betisMatch.rivalId,
  desc(betisMatch.atHome),
]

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
