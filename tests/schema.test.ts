import { eq } from 'drizzle-orm'
import { beforeEach, expect, test } from 'vitest'
import { betisMatch, competition, importRun, match, season, source, team } from '@/db/schema'
import type { Database } from '@/db/types'
import { createTestDb } from './db'

let db: Database
let runId: number

beforeEach(async () => {
  db = await createTestDb()
  await db
    .insert(source)
    .values({ id: 'openfootball', name: 'openfootball', licence: 'CC0', url: 'u', credit: 'c' })
  const [run] = await db
    .insert(importRun)
    .values({ sourceId: 'openfootball', revision: 'x' })
    .returning()
  runId = run.id
  await db.insert(competition).values({ id: 'copa', name: 'Copa del Rey', kind: 'cup' })
  await db.insert(season).values({ id: 2021, label: '2021-22' })
  await db
    .insert(team)
    .values(['betis', 'valencia', 'sevilla'].map((id) => ({ id, name: id, country: 'ESP' })))
})

async function insertMatch(overrides: Partial<typeof match.$inferInsert> = {}) {
  await db.insert(match).values({
    slug: 'final',
    competitionId: 'copa',
    seasonId: 2021,
    phase: 'final',
    playedOn: '2022-04-23',
    homeId: 'betis',
    awayId: 'valencia',
    status: 'played',
    homeGoals: 1,
    awayGoals: 1,
    sourceId: 'openfootball',
    sourceRef: 'x:1',
    importRunId: runId,
    ...overrides,
  })
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    return String((error as Error).cause)
  }
  throw new Error('La base aceptó la fila')
}

test('una tanda cuenta como empate y dice quién pasa', async () => {
  await insertMatch({ homePens: 5, awayPens: 4 })
  const [row] = await db.select().from(betisMatch).where(eq(betisMatch.slug, 'final'))
  expect(row).toMatchObject({
    rivalId: 'valencia',
    result: 'draw',
    wonShootout: true,
    atHome: true,
  })
})

test('una derrota fuera se lee desde el Betis', async () => {
  await insertMatch({ homeId: 'sevilla', awayId: 'betis', homeGoals: 2, awayGoals: 1 })
  const [row] = await db.select().from(betisMatch)
  expect(row).toMatchObject({
    rivalId: 'sevilla',
    result: 'loss',
    goalsFor: 1,
    goalsAgainst: 2,
    atHome: false,
    wonShootout: null,
  })
})

test('rechaza asistencia 0', async () => {
  expect(await rejection(insertMatch({ attendance: 0 }))).toContain('match_attendance_positive')
})

test('rechaza un partido jugado sin goles', async () => {
  expect(await rejection(insertMatch({ homeGoals: null }))).toContain('match_score_when_finished')
})

test('rechaza repetir el mismo partido', async () => {
  await insertMatch()
  expect(await rejection(insertMatch({ slug: 'otro' }))).toContain('match_identity')
})
