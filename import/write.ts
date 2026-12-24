import {
  and,
  DrizzleQueryError,
  eq,
  getTableColumns,
  inArray,
  notInArray,
  sql,
  type SQL,
} from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import {
  competition,
  importRun,
  lineupEntry,
  match,
  matchCorrection,
  matchEvent,
  matchOfficial,
  person,
  personAlias,
  season,
  source,
  standing,
  team,
  teamAlias,
  venue,
} from '@/db/schema'
import type { Database } from '@/db/types'
import type { Archive } from './archive'
import { seasonLabel } from './files'
import { personId } from './names'
import { BETIS, isAuthorFrom, isLeague, type FinalMatch } from './normalise'
import { SOURCES } from './sources'
import { standings } from './standings'
import type { Side, SourceId } from './types'

export type ImportReport = { counts: Record<string, number>; missing: string[] }

type Runs = Map<SourceId, number>

type Rows<T extends PgTable> = T['$inferInsert'][]

const LOCK = 1907
const BATCH = 500

// Los nombres impresos son de openfootball; las demás fuentes ya vienen con nuestros ids.
const ALIAS_SOURCE: SourceId = 'openfootball'

const COMPETITIONS: Rows<typeof competition> = [
  { id: 'liga', name: 'Primera División', kind: 'league' },
  { id: 'segunda', name: 'Segunda División', kind: 'league' },
  { id: 'copa', name: 'Copa del Rey', kind: 'cup' },
  { id: 'copa-liga', name: 'Copa de la Liga', kind: 'cup' },
  { id: 'supercopa', name: 'Supercopa de España', kind: 'cup' },
  { id: 'champions-league', name: 'Champions League', kind: 'cup' },
  { id: 'copa-uefa', name: 'Copa de la UEFA', kind: 'cup' },
  { id: 'recopa', name: 'Recopa de Europa', kind: 'cup' },
  { id: 'copa-ferias', name: 'Copa de Ferias', kind: 'cup' },
  { id: 'europa-league', name: 'Europa League', kind: 'cup' },
  { id: 'conference-league', name: 'Conference League', kind: 'cup' },
]

// Drizzle envuelve los errores con la consulta entera; el motivo está dentro.
export const reasonOf = (error: unknown): string => {
  if (error instanceof DrizzleQueryError && error.cause) return reasonOf(error.cause)
  if (error instanceof AggregateError && error.errors.length) return reasonOf(error.errors[0])
  return error instanceof Error ? error.message : String(error)
}

function batches<T>(rows: T[]): T[][] {
  const count = Math.ceil(rows.length / BATCH)
  return Array.from({ length: count }, (_, i) => rows.slice(i * BATCH, (i + 1) * BATCH))
}

async function insertAll<T extends PgTable>(tx: Database, table: T, rows: Rows<T>) {
  for (const batch of batches(rows)) await tx.insert(table).values(batch)
}

// En una fila que ya existe, cada columna indicada toma el valor nuevo.
function incoming<T extends PgTable>(table: T, keys: (keyof T['$inferInsert'] & string)[]) {
  const columns = getTableColumns(table)
  return Object.fromEntries(
    keys.map((key) => [key, sql`excluded.${sql.identifier(columns[key].name)}`]),
  ) as Record<string, SQL>
}

const identity = (m: {
  competitionId: string
  seasonId: number
  phase: string
  homeId: string
  awayId: string
}) => [m.competitionId, m.seasonId, m.phase, m.homeId, m.awayId].join('|')

function matchRow(m: FinalMatch, runs: Runs): typeof match.$inferInsert {
  return {
    slug: m.slug,
    competitionId: m.competition,
    seasonId: m.season,
    phase: m.phase,
    matchday: m.matchday,
    playedOn: m.date,
    localTime: m.localTime,
    kickoff: m.kickoff,
    homeId: m.homeId,
    awayId: m.awayId,
    venueId: m.venueId,
    neutral: m.neutral,
    status: m.status,
    homeGoals: m.score?.goals[0],
    awayGoals: m.score?.goals[1],
    homeGoals90: m.score?.ninety?.[0],
    awayGoals90: m.score?.ninety?.[1],
    homeGoalsHt: m.score?.halfTime?.[0],
    awayGoalsHt: m.score?.halfTime?.[1],
    homePens: m.score?.pens?.[0],
    awayPens: m.score?.pens?.[1],
    extraTime: m.score?.extraTime ?? false,
    attendance: m.attendance,
    sourceId: m.source,
    sourceRef: m.sourceRef,
    importRunId: runs.get(m.source)!,
  }
}

async function writeReferences(tx: Database, { matches, names }: Archive) {
  const seasons = [...new Set(matches.map((m) => m.season))]
  await tx
    .insert(competition)
    .values(COMPETITIONS)
    .onConflictDoUpdate({ target: competition.id, set: incoming(competition, ['name', 'kind']) })
  await tx
    .insert(season)
    .values(seasons.map((id) => ({ id, label: seasonLabel(id) })))
    .onConflictDoNothing()
  await tx
    .insert(team)
    .values(names.teams.map(({ id, name, country }) => ({ id, name, country })))
    .onConflictDoUpdate({ target: team.id, set: incoming(team, ['name', 'country']) })
  await tx
    .insert(venue)
    .values(names.venues.map(({ id, name, city }) => ({ id, name, city })))
    .onConflictDoUpdate({ target: venue.id, set: incoming(venue, ['name', 'city']) })
  await tx
    .insert(person)
    .values(names.people.map(({ id, name }) => ({ id, name })))
    .onConflictDoUpdate({ target: person.id, set: incoming(person, ['name']) })
  await tx
    .insert(teamAlias)
    .values(
      names.teams.flatMap(({ id, printed }) =>
        printed.map((alias) => ({ sourceId: ALIAS_SOURCE, alias, teamId: id })),
      ),
    )
    .onConflictDoUpdate({
      target: [teamAlias.sourceId, teamAlias.alias],
      set: incoming(teamAlias, ['teamId']),
    })
  await tx
    .insert(personAlias)
    .values(
      names.people.flatMap(({ id, printed }) =>
        printed.map((alias) => ({ sourceId: ALIAS_SOURCE, alias, personId: id })),
      ),
    )
    .onConflictDoUpdate({
      target: [personAlias.sourceId, personAlias.alias],
      set: incoming(personAlias, ['personId']),
    })
}

// Devuelve el id de cada partido por su slug en esta importación.
async function writeMatches(tx: Database, matches: FinalMatch[], runs: Runs) {
  const moved = sql`(${match.playedOn}, ${match.localTime}, ${match.kickoff}, ${match.venueId}, ${match.status})
    IS DISTINCT FROM
    (excluded.played_on, excluded.local_time, excluded.kickoff, excluded.venue_id, excluded.status)`
  const ids = new Map<string, number>()
  for (const batch of batches(matches)) {
    const rows = await tx
      .insert(match)
      .values(batch.map((m) => matchRow(m, runs)))
      .onConflictDoUpdate({
        target: [match.competitionId, match.seasonId, match.phase, match.homeId, match.awayId],
        // El slug no está aquí: se fija una vez y no cambia.
        set: {
          ...incoming(match, [
            'matchday',
            'playedOn',
            'localTime',
            'kickoff',
            'venueId',
            'neutral',
            'status',
            'homeGoals',
            'awayGoals',
            'homeGoals90',
            'awayGoals90',
            'homeGoalsHt',
            'awayGoalsHt',
            'homePens',
            'awayPens',
            'extraTime',
            'attendance',
            'sourceId',
            'sourceRef',
            'importRunId',
          ]),
          calendarSequence: sql`${match.calendarSequence} + (${moved})::int`,
        },
      })
      .returning({
        id: match.id,
        competitionId: match.competitionId,
        seasonId: match.seasonId,
        phase: match.phase,
        homeId: match.homeId,
        awayId: match.awayId,
      })
    const stored = new Map(rows.map((row) => [identity(row), row.id]))
    for (const m of batch) {
      const key = identity({ ...m, competitionId: m.competition, seasonId: m.season })
      ids.set(m.slug, stored.get(key)!)
    }
  }
  return ids
}

async function writeDetails(
  tx: Database,
  { matches, names, corrections }: Archive,
  ids: Map<string, number>,
  runs: Runs,
) {
  const lineups: Rows<typeof lineupEntry> = []
  const events: Rows<typeof matchEvent> = []
  const officials: Rows<typeof matchOfficial> = []

  for (const { slug, homeId, awayId, detail } of matches) {
    if (!detail || (homeId !== BETIS && awayId !== BETIS)) continue
    const matchId = ids.get(slug)!
    const teamOf = { home: homeId, away: awayId }
    const betisSide: Side = homeId === BETIS ? 'home' : 'away'
    const personOf = (name: string, isBetis: boolean) => (isBetis ? personId(names, name) : null)

    for (const side of ['home', 'away'] as const) {
      detail[side].forEach(({ name, ...player }, seq) =>
        lineups.push({
          ...player,
          matchId,
          teamId: teamOf[side],
          seq,
          printedName: name,
          personId: personOf(name, side === betisSide),
        }),
      )
    }
    detail.events.forEach((event, seq) =>
      events.push({
        matchId,
        seq,
        teamId: teamOf[event.side],
        kind: event.kind,
        minute: event.minute,
        added: event.added,
        printedName: event.name,
        personId: personOf(event.name, isAuthorFrom(betisSide, event)),
      }),
    )
    detail.officials.forEach((name, seq) => officials.push({ matchId, seq, name }))
  }

  const imported = tx
    .select({ id: match.id })
    .from(match)
    .where(inArray(match.importRunId, [...runs.values()]))
  for (const table of [lineupEntry, matchEvent, matchOfficial, matchCorrection]) {
    await tx.delete(table).where(inArray(table.matchId, imported))
  }
  await insertAll(tx, lineupEntry, lineups)
  await insertAll(tx, matchEvent, events)
  await insertAll(tx, matchOfficial, officials)
  await insertAll(
    tx,
    matchCorrection,
    corrections.map(({ match: slug, field, sourceUrl, recordedOn, note }) => ({
      matchId: ids.get(slug)!,
      field,
      sourceUrl,
      recordedOn,
      note,
    })),
  )
  return { lineups: lineups.length, events: events.length, officials: officials.length }
}

async function writeStandings(tx: Database, matches: FinalMatch[]) {
  const leagues = Map.groupBy(matches.filter(isLeague), (m) => `${m.competition}|${m.season}`)
  let count = 0
  for (const list of leagues.values()) {
    const { competition: competitionId, season: seasonId } = list[0]
    const rows = standings(list).map((row) => ({ ...row, competitionId, seasonId }))
    await tx
      .delete(standing)
      .where(and(eq(standing.competitionId, competitionId), eq(standing.seasonId, seasonId)))
    await insertAll(tx, standing, rows)
    count += rows.length
  }
  return count
}

async function write(tx: Database, archive: Archive, runs: Runs): Promise<ImportReport> {
  const [lock] = await tx
    .select({ acquired: sql<boolean>`acquired` })
    .from(sql`pg_try_advisory_xact_lock(${LOCK}) AS acquired`)
  if (!lock.acquired) throw new Error('Ya hay una importación en marcha')

  await writeReferences(tx, archive)
  const ids = await writeMatches(tx, archive.matches, runs)
  const details = await writeDetails(tx, archive, ids, runs)
  const table = await writeStandings(tx, archive.matches)
  const missing = await tx
    .select({ slug: match.slug, sourceId: match.sourceId })
    .from(match)
    .where(notInArray(match.importRunId, [...runs.values()]))
    .orderBy(match.slug)

  const counts = { matches: ids.size, ...details, standings: table, missing: missing.length }
  for (const [sourceId, runId] of runs) {
    const own = {
      matches: archive.matches.filter((m) => m.source === sourceId).length,
      missing: missing.filter((row) => row.sourceId === sourceId).length,
    }
    await tx
      .update(importRun)
      .set({ status: 'ok', finishedAt: new Date(), counts: own })
      .where(eq(importRun.id, runId))
  }
  return { counts, missing: missing.map((row) => row.slug) }
}

export async function writeArchive(db: Database, archive: Archive): Promise<ImportReport> {
  await db
    .insert(source)
    .values(
      SOURCES.map(({ id, name, licence, url, credit }) => ({ id, name, licence, url, credit })),
    )
    .onConflictDoUpdate({
      target: source.id,
      set: incoming(source, ['name', 'licence', 'url', 'credit']),
    })
  // Fuera de la transacción, para que un fallo quede anotado.
  const started = await db
    .insert(importRun)
    .values(SOURCES.map(({ id, revision }) => ({ sourceId: id, revision })))
    .returning({ id: importRun.id, sourceId: importRun.sourceId })
  const runs: Runs = new Map(started.map((run) => [run.sourceId as SourceId, run.id]))

  try {
    return await db.transaction((tx) => write(tx, archive, runs))
  } catch (cause) {
    const error = reasonOf(cause)
    await db
      .update(importRun)
      .set({ status: 'failed', finishedAt: new Date(), error })
      .where(inArray(importRun.id, [...runs.values()]))
    throw new Error(error, { cause })
  }
}
