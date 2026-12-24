import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { beforeEach, expect, inject, test } from 'vitest'
import {
  betisMatch,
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
import { loadArchive, type Archive } from '@/import/archive'
import type { FinalMatch } from '@/import/normalise'
import { SOURCES } from '@/import/sources'
import { writeArchive } from '@/import/write'
import { openArchive } from './archive-db'
import { createTestDb } from './db'

const ALAVES = '2025-26-liga-betis-alaves'
// La carga y la repetición parten de la importación completa que comparten todas las pruebas.
// El resto va mucho más rápido con estas temporadas.
const recent = ({ matches, corrections, names }: Archive): Archive => ({
  names,
  matches: matches.filter((m) => m.season >= 2021),
  corrections: corrections.filter((c) => c.match >= '2021'),
})
const complete = loadArchive()
const archive = recent(complete)
let db: Database

beforeEach(async () => {
  db = await createTestDb()
})

const withMatch = (slug: string, change: (m: FinalMatch) => FinalMatch): Archive => ({
  ...archive,
  matches: archive.matches.map((m) => (m.slug === slug ? change(m) : m)),
})

async function balance(filter: { rival?: string; competitions?: string[] } = {}) {
  const total = (condition: string) =>
    sql<number>`(count(*) filter (where result = ${condition}))::int`
  const [row] = await db
    .select({
      played: sql<number>`count(*)::int`,
      won: total('win'),
      drawn: total('draw'),
      lost: total('loss'),
      goalsFor: sql<number>`sum(goals_for)::int`,
      goalsAgainst: sql<number>`sum(goals_against)::int`,
    })
    .from(betisMatch)
    .where(
      and(
        filter.rival ? eq(betisMatch.rivalId, filter.rival) : undefined,
        filter.competitions ? inArray(betisMatch.competitionId, filter.competitions) : undefined,
      ),
    )
  return row
}

const tables = {
  source,
  competition,
  season,
  team,
  teamAlias,
  venue,
  person,
  personAlias,
  match,
  matchCorrection,
  lineupEntry,
  matchEvent,
  matchOfficial,
  standing,
}

async function contents() {
  const result: Record<string, unknown[]> = {}
  for (const [name, table] of Object.entries(tables) as [string, PgTable][]) {
    const rows = (await db.select().from(table)) as Record<string, unknown>[]
    result[name] = rows.map((row) => JSON.stringify({ ...row, importRunId: undefined })).sort()
  }
  return result
}

const stored = async (slug: string) =>
  (await db.select().from(match).where(eq(match.slug, slug)))[0]

const points = async () => {
  const [row] = await db
    .select()
    .from(standing)
    .where(and(eq(standing.seasonId, 2025), eq(standing.teamId, 'betis')))
  return row.points
}

test('carga el archivo completo', async () => {
  db = await openArchive()
  const report = inject('report')
  expect(await balance()).toEqual({
    played: 3532,
    won: 1433,
    drawn: 881,
    lost: 1218,
    goalsFor: 5021,
    goalsAgainst: 4737,
  })
  expect(await balance({ rival: 'sevilla' })).toEqual({
    played: 145,
    won: 42,
    drawn: 37,
    lost: 66,
    goalsFor: 169,
    goalsAgainst: 218,
  })
  expect(await balance({ competitions: ['liga', 'segunda'] })).toMatchObject({
    won: 1173,
    drawn: 754,
    lost: 1045,
    goalsFor: 4137,
    goalsAgainst: 4041,
  })
  expect(await balance({ competitions: ['copa'] })).toMatchObject({
    won: 196,
    drawn: 97,
    lost: 134,
    goalsFor: 699,
    goalsAgainst: 553,
  })
  expect(await balance({ competitions: ['europa-league', 'conference-league'] })).toMatchObject({
    won: 30,
    drawn: 17,
    lost: 16,
    goalsFor: 95,
    goalsAgainst: 65,
  })
  expect(await db.$count(match)).toBe(27788)
  expect(await db.$count(standing)).toBe(1559)
  expect(await db.$count(lineupEntry, eq(lineupEntry.starter, true))).toBe(836)
  expect(
    await db.$count(matchEvent, inArray(matchEvent.kind, ['goal', 'penalty', 'own_goal'])),
  ).toBe(107)
  expect(await db.$count(matchCorrection)).toBe(4)
  expect(report).toMatchObject({ counts: { matches: 27788, standings: 1559 }, missing: [] })
  const runs = await db.select().from(importRun).orderBy(asc(importRun.id))
  expect(runs).toMatchObject(
    SOURCES.map(({ id, revision }) => ({ sourceId: id, revision, status: 'ok', error: null })),
  )
  expect(runs.map((run) => run.counts.matches)).toEqual([5467, 14364, 7530, 427])
})

test('guarda la ficha con las personas del Betis', async () => {
  await writeArchive(db, archive)
  const { id } = await stored('2025-26-liga-betis-athletic')
  const goals = await db
    .select()
    .from(matchEvent)
    .where(and(eq(matchEvent.matchId, id), inArray(matchEvent.kind, ['goal', 'own_goal'])))
    .orderBy(asc(matchEvent.seq))
  expect(goals).toMatchObject([
    { teamId: 'betis', personId: 'bakambu', minute: 90, added: 7 },
    { teamId: 'athletic', personId: 'marc-bartra', kind: 'own_goal' },
    { teamId: 'athletic', personId: null, printedName: 'Aitor PAREDES' },
  ])
  const rivals = await db.$count(
    lineupEntry,
    and(sql`${lineupEntry.teamId} <> 'betis'`, sql`${lineupEntry.personId} IS NOT NULL`),
  )
  expect(rivals).toBe(0)
  expect(
    await db.$count(lineupEntry, and(eq(lineupEntry.teamId, 'betis'), sql`person_id IS NULL`)),
  ).toBe(0)
  expect(await db.$count(matchOfficial, eq(matchOfficial.matchId, id))).toBe(3)
})

test('guarda la prórroga y la tanda aparte', async () => {
  await writeArchive(db, archive)
  expect(await stored('2021-22-copa-final-betis-valencia')).toMatchObject({
    homeGoals: 1,
    homeGoals90: 1,
    homePens: 5,
    awayPens: 4,
    extraTime: true,
    neutral: true,
  })
  expect(await stored(ALAVES)).toMatchObject({ homeGoals90: null, homeGoalsHt: 1 })
})

test('importar dos veces deja lo mismo', async () => {
  db = await openArchive()
  const first = await contents()
  const report = await writeArchive(db, complete)
  expect(await contents()).toEqual(first)
  expect(report.missing).toEqual([])
  expect(await db.$count(match, sql`${match.calendarSequence} <> 0`)).toBe(0)
  expect(await db.$count(importRun)).toBe(2 * SOURCES.length)
})

test('un partido aplazado sigue siendo el mismo', async () => {
  await writeArchive(db, archive)
  const before = await stored(ALAVES)
  await writeArchive(
    db,
    withMatch(ALAVES, (m) => ({ ...m, date: '2025-10-01' })),
  )
  expect(await stored(ALAVES)).toMatchObject({
    id: before.id,
    slug: ALAVES,
    playedOn: '2025-10-01',
    calendarSequence: 1,
  })
  expect(await db.$count(match, sql`${match.calendarSequence} <> 0`)).toBe(1)
})

test('un partido que falta se avisa y no se borra', async () => {
  await writeArchive(db, archive)
  const less = { ...archive, matches: archive.matches.filter((m) => m.slug !== ALAVES) }
  expect((await writeArchive(db, less)).missing).toEqual([ALAVES])
  expect(await stored(ALAVES)).toBeDefined()
})

test('un marcador corregido cambia la clasificación', async () => {
  await writeArchive(db, archive)
  expect(await points()).toBe(60)
  const fix = {
    match: ALAVES,
    field: 'homeGoals' as const,
    value: 0,
    sourceUrl: 'https://example.com',
    recordedOn: '2026-12-22',
  }
  const corrected = recent(loadArchive([...complete.corrections, fix]))
  await writeArchive(db, corrected)
  expect(await points()).toBe(58)
  const { id } = await stored(ALAVES)
  expect(
    await db.select().from(matchCorrection).where(eq(matchCorrection.matchId, id)),
  ).toMatchObject([{ field: 'homeGoals', sourceUrl: 'https://example.com' }])

  await writeArchive(db, archive)
  expect(await points()).toBe(60)
  expect(await db.$count(matchCorrection)).toBe(2)
})

test('un fallo a medias no toca lo que había', async () => {
  await writeArchive(db, archive)
  const before = await contents()
  const [first] = archive.matches
  const broken = {
    ...withMatch(ALAVES, (m) => ({ ...m, date: '2025-10-01' })),
  }
  broken.matches = [...broken.matches, { ...first, homeId: 'celtic', awayId: 'rangers' }]
  await expect(writeArchive(db, broken)).rejects.toThrow('match_slug_unique')
  expect(await contents()).toEqual(before)
  const runs = await db.select().from(importRun).orderBy(asc(importRun.id))
  expect(runs).toHaveLength(2 * SOURCES.length)
  expect(runs.at(-1)).toMatchObject({
    status: 'failed',
    error: expect.stringContaining('match_slug_unique'),
    finishedAt: expect.any(Date),
  })
})

test('no se pisan dos importaciones', async () => {
  const busy = new Proxy(db, {
    get(target, key) {
      if (key !== 'transaction') return Reflect.get(target, key)
      return (work: (tx: unknown) => Promise<unknown>) =>
        work({ select: () => ({ from: async () => [{ acquired: false }] }) })
    },
  })
  await expect(writeArchive(busy, archive)).rejects.toThrow('Ya hay una importación en marcha')
  expect(await db.$count(match)).toBe(0)
  expect(await db.select().from(importRun)).toMatchObject(SOURCES.map(() => ({ status: 'failed' })))
})
