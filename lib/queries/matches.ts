import { and, asc, between, desc, eq, gt, isNull, lt, or, type SQL } from 'drizzle-orm'
import {
  betisMatch,
  competition,
  lineupEntry,
  match,
  matchCorrection,
  matchEvent,
  matchOfficial,
  person,
  season,
  source,
  team,
  venue,
} from '@/db/schema'
import type { Database } from '@/db/types'
import { nombreLegible } from '@/lib/texto'
import { matchRows, newestFirst, summaryColumns, type MatchRow, type Summary } from './common'

const PAGE_SIZE = 50

const CAMPOS = ['casa', 'fuera', 'neutral'] as const
const RESULTADOS = ['ganado', 'empatado', 'perdido'] as const
const RESULT = { ganado: 'win', empatado: 'draw', perdido: 'loss' } as const

export type Filters = {
  temporada?: string
  competicion?: string
  rival?: string
  campo?: (typeof CAMPOS)[number]
  resultado?: (typeof RESULTADOS)[number]
}

export type Named = { id: string; name: string }
export type Options = { temporadas: string[]; competiciones: Named[]; rivales: Named[] }
export type Params = Record<string, string | string[] | undefined>

export async function filterOptions(db: Database): Promise<Options> {
  const [temporadas, competiciones, rivales] = await Promise.all([
    db
      .selectDistinct({ id: season.id, label: season.label })
      .from(season)
      .innerJoin(betisMatch, eq(betisMatch.seasonId, season.id))
      .orderBy(desc(season.id)),
    db
      .selectDistinct({ id: competition.id, name: competition.name })
      .from(competition)
      .innerJoin(betisMatch, eq(betisMatch.competitionId, competition.id))
      .orderBy(competition.name),
    db
      .selectDistinct({ id: team.id, name: team.name })
      .from(team)
      .innerJoin(betisMatch, eq(betisMatch.rivalId, team.id)),
  ])
  return {
    temporadas: temporadas.map((row) => row.label),
    competiciones,
    rivales: rivales.sort((a, b) => a.name.localeCompare(b.name, 'es')),
  }
}

export function parseFilters(params: Params, options: Options): { filters: Filters; page: number } {
  const pick = <T extends string>(key: string, allowed: readonly T[]): { [k: string]: T } => {
    const value = [params[key]].flat()[0]
    const found = allowed.find((item) => item === value)
    return found ? { [key]: found } : {}
  }
  const ids = (list: Named[]) => list.map((item) => item.id)
  const page = [params.pagina].flat()[0] ?? ''
  return {
    filters: {
      ...pick('temporada', options.temporadas),
      ...pick('competicion', ids(options.competiciones)),
      ...pick('rival', ids(options.rivales)),
      ...pick('campo', CAMPOS),
      ...pick('resultado', RESULTADOS),
    },
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  }
}

function conditions({ temporada, competicion, rival, campo, resultado }: Filters) {
  const list: SQL[] = []
  if (temporada) list.push(eq(season.label, temporada))
  if (competicion) list.push(eq(betisMatch.competitionId, competicion))
  if (rival) list.push(eq(betisMatch.rivalId, rival))
  if (campo) list.push(eq(betisMatch.neutral, campo === 'neutral'))
  if (campo === 'casa' || campo === 'fuera') list.push(eq(betisMatch.atHome, campo === 'casa'))
  if (resultado) list.push(eq(betisMatch.result, RESULT[resultado]))
  return and(...list)
}

export async function listMatches(
  db: Database,
  filters: Filters,
  page: number,
): Promise<{ rows: MatchRow[]; summary: Summary; page: number; pages: number }> {
  const where = conditions(filters)
  const [summary] = await db
    .select(summaryColumns)
    .from(betisMatch)
    .innerJoin(season, eq(season.id, betisMatch.seasonId))
    .where(where)
  const pages = Math.max(1, Math.ceil(summary.played / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = await matchRows(db)
    .where(where)
    .orderBy(...newestFirst)
    .limit(PAGE_SIZE)
    .offset((current - 1) * PAGE_SIZE)
  return { rows, summary, page: current, pages }
}

export type Player = {
  personId: string | null
  name: string
  captain: boolean
  onMinute: number | null
  offMinute: number | null
  starter: boolean
}
export type MatchEvent = {
  kind: (typeof matchEvent.$inferSelect)['kind']
  minute: number
  added: number | null
  name: string
  teamId: string
}
// Con `gap`, entre los dos puede haber partidos sin fecha.
export type Neighbour = { slug: string; label: string; gap: boolean } | null
export type MatchDetail = MatchRow & {
  localTime: string | null
  venue: { name: string; city: string } | null
  attendance: number | null
  extraTime: boolean
  ninety: [number, number] | null
  halfTime: [number, number] | null
  status: string
  goals: MatchEvent[]
  cards: MatchEvent[]
  lineups: { home: Player[]; away: Player[] }
  officials: string[]
  source: { name: string; url: string }
  corrections: { field: string; sourceUrl: string }[]
  previous: Neighbour
  next: Neighbour
}

const pair = (a: number | null, b: number | null): [number, number] | null =>
  a === null || b === null ? null : [a, b]

async function neighbour(db: Database, row: MatchRow, side: 'previous' | 'next') {
  if (!row.date) return null
  const beyond = side === 'next' ? gt : lt
  const order = side === 'next' ? asc : desc
  const [found] = await matchRows(db)
    .where(
      or(
        beyond(betisMatch.playedOn, row.date),
        and(eq(betisMatch.playedOn, row.date), beyond(betisMatch.slug, row.slug)),
      ),
    )
    .orderBy(order(betisMatch.playedOn), order(betisMatch.slug))
    .limit(1)
  if (!found) return null
  const [first, last] = [row.seasonId, found.seasonId].sort((a, b) => a - b)
  const undated = await db
    .select({ id: betisMatch.id })
    .from(betisMatch)
    .where(and(isNull(betisMatch.playedOn), between(betisMatch.seasonId, first, last)))
    .limit(1)
  const label = `${found.home.name} - ${found.away.name}`
  return { slug: found.slug, label, gap: undated.length > 0 }
}

export async function matchDetail(db: Database, slug: string): Promise<MatchDetail | null> {
  const [row] = await matchRows(db).where(eq(betisMatch.slug, slug))
  if (!row) return null

  const [stored] = await db
    .select({ match, venue, source })
    .from(match)
    .innerJoin(source, eq(source.id, match.sourceId))
    .leftJoin(venue, eq(venue.id, match.venueId))
    .where(eq(match.slug, slug))
  const { id } = stored.match

  const [players, events, officials, corrections, previous, next] = await Promise.all([
    db
      .select({ entry: lineupEntry, name: person.name })
      .from(lineupEntry)
      .leftJoin(person, eq(person.id, lineupEntry.personId))
      .where(eq(lineupEntry.matchId, id))
      .orderBy(lineupEntry.seq),
    db
      .select({ event: matchEvent, name: person.name })
      .from(matchEvent)
      .leftJoin(person, eq(person.id, matchEvent.personId))
      .where(eq(matchEvent.matchId, id))
      .orderBy(matchEvent.minute, matchEvent.added, matchEvent.seq),
    db.select().from(matchOfficial).where(eq(matchOfficial.matchId, id)).orderBy(matchOfficial.seq),
    db
      .select({ field: matchCorrection.field, sourceUrl: matchCorrection.sourceUrl })
      .from(matchCorrection)
      .where(eq(matchCorrection.matchId, id)),
    neighbour(db, row, 'previous'),
    neighbour(db, row, 'next'),
  ])

  const lineup = (teamId: string): Player[] =>
    players
      .filter(({ entry }) => entry.teamId === teamId)
      .map(({ entry: { personId, printedName, captain, onMinute, offMinute, starter }, name }) => ({
        personId,
        name: name ?? nombreLegible(printedName),
        captain,
        onMinute,
        offMinute,
        starter,
      }))
  const named: MatchEvent[] = events
    // Los minutos sin añadido van antes que los del añadido.
    .sort((a, b) => a.event.minute - b.event.minute || (a.event.added ?? 0) - (b.event.added ?? 0))
    .map(({ event: { kind, minute, added, teamId, printedName }, name }) => ({
      kind,
      minute,
      added,
      teamId,
      name: name ?? nombreLegible(printedName),
    }))
  const isGoal = ({ kind }: MatchEvent) => ['goal', 'penalty', 'own_goal'].includes(kind)

  const m = stored.match
  return {
    ...row,
    localTime: m.localTime?.slice(0, 5) ?? null,
    venue: stored.venue && { name: stored.venue.name, city: stored.venue.city },
    attendance: m.attendance,
    extraTime: m.extraTime,
    ninety: pair(m.homeGoals90, m.awayGoals90),
    halfTime: pair(m.homeGoalsHt, m.awayGoalsHt),
    status: m.status,
    goals: named.filter(isGoal),
    cards: named.filter((event) => !isGoal(event)),
    lineups: { home: lineup(row.home.id), away: lineup(row.away.id) },
    officials: officials.map((official) => nombreLegible(official.name)),
    source: { name: stored.source.name, url: stored.source.url },
    corrections,
    previous,
    next,
  }
}
