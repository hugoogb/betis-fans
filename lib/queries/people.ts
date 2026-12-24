import { and, desc, eq, isNotNull, or, sql } from 'drizzle-orm'
import { betisMatch, lineupEntry, matchEvent, person, season } from '@/db/schema'
import type { Database } from '@/db/types'
import { matchRows, type MatchRow } from './common'

export type PlayerRow = {
  id: string
  name: string
  played: number
  starts: number
  goals: number
  yellows: number
  reds: number
}

const onPitch = or(eq(lineupEntry.starter, true), isNotNull(lineupEntry.onMinute))

// De momento solo 2025-26 tiene alineaciones.
export async function squadSeason(db: Database): Promise<string | null> {
  const [row] = await db
    .select({ label: season.label })
    .from(lineupEntry)
    .innerJoin(betisMatch, eq(betisMatch.id, lineupEntry.matchId))
    .innerJoin(season, eq(season.id, betisMatch.seasonId))
    .orderBy(desc(season.id))
    .limit(1)
  return row?.label ?? null
}

export async function squad(db: Database): Promise<PlayerRow[]> {
  const countOf = (...kinds: string[]) =>
    sql<number>`(count(*) filter (where ${matchEvent.kind} in ${kinds}))::int`
  const [apps, events] = await Promise.all([
    db
      .select({
        id: person.id,
        name: person.name,
        played: sql<number>`count(*)::int`,
        starts: sql<number>`(count(*) filter (where ${lineupEntry.starter}))::int`,
      })
      .from(lineupEntry)
      .innerJoin(person, eq(person.id, lineupEntry.personId))
      .where(onPitch)
      .groupBy(person.id, person.name),
    db
      .select({
        id: matchEvent.personId,
        goals: countOf('goal', 'penalty'),
        yellows: countOf('yellow', 'second_yellow'),
        reds: countOf('red', 'second_yellow'),
      })
      .from(matchEvent)
      .where(isNotNull(matchEvent.personId))
      .groupBy(matchEvent.personId),
  ])
  const byId = new Map(events.map((row) => [row.id, row]))
  return apps
    .map((row) => {
      const { goals = 0, yellows = 0, reds = 0 } = byId.get(row.id) ?? {}
      return { ...row, goals, yellows, reds }
    })
    .sort(
      (a, b) => b.played - a.played || b.starts - a.starts || a.name.localeCompare(b.name, 'es'),
    )
}

export async function player(
  db: Database,
  id: string,
): Promise<(PlayerRow & { matches: MatchRow[] }) | null> {
  const row = (await squad(db)).find((found) => found.id === id)
  if (!row) return null
  const matches = await matchRows(db)
    .innerJoin(lineupEntry, eq(lineupEntry.matchId, betisMatch.id))
    .where(and(eq(lineupEntry.personId, id), onPitch))
    .orderBy(desc(betisMatch.playedOn))
  return { ...row, matches }
}
