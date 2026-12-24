import { beforeAll, expect, test } from 'vitest'
import type { Database } from '@/db/types'
import { PHASES, type Phase } from '@/import/phases'
import { coverage, type Summary } from '@/lib/queries/common'
import {
  filterOptions,
  listMatches,
  matchDetail,
  parseFilters,
  type Filters,
} from '@/lib/queries/matches'
import { rival, rivals } from '@/lib/queries/rivals'
import { category, season, seasons, withLeague } from '@/lib/queries/seasons'
import { openArchive } from './archive-db'

let db: Database
beforeAll(async () => {
  db = await openArchive()
})

const numbers = (s: Summary) => [s.played, s.won, s.drawn, s.lost, s.goalsFor, s.goalsAgainst]

test.each<[Filters, number[], number]>([
  [{}, [3532, 1433, 881, 1218, 5021, 4737], 71],
  [{ temporada: '2021-22' }, [56, 29, 13, 14, 100, 63], 2],
  [{ temporada: '2021-22', competicion: 'copa' }, [8, 6, 2, 0, 21, 6], 1],
  [{ rival: 'sevilla' }, [145, 42, 37, 66, 169, 218], 3],
  [{ rival: 'sevilla', campo: 'casa' }, [73, 25, 24, 24, 87, 90], 2],
  [{ rival: 'sevilla', campo: 'fuera' }, [72, 17, 13, 42, 82, 128], 2],
  [{ rival: 'hjk', resultado: 'perdido' }, [0, 0, 0, 0, 0, 0], 1],
])('balance con %o', async (filters, expected, pages) => {
  const list = await listMatches(db, filters, 1)
  expect(numbers(list.summary)).toEqual(expected)
  expect(list.pages).toBe(pages)
  expect(list.rows).toHaveLength(Math.min(50, expected[0]))
})

test('orden y páginas de la lista', async () => {
  const slugs = async (filters: Filters, page = 1) =>
    (await listMatches(db, filters, page)).rows.map((row) => row.slug)
  expect((await slugs({}))[0]).toBe('2025-26-liga-betis-levante')
  expect(await slugs({}, 71)).toHaveLength(32)
  expect((await listMatches(db, {}, 999)).page).toBe(71)
  expect(await slugs({ campo: 'neutral' })).toHaveLength(14)
  const wins = await slugs({ rival: 'sevilla', campo: 'fuera', resultado: 'ganado' })
  expect(wins.slice(0, 2)).toEqual(['2025-26-liga-sevilla-betis', '2017-18-liga-sevilla-betis'])
})

test('los partidos sin fecha cierran su temporada', async () => {
  const pages = await Promise.all(Array.from({ length: 71 }, (_, i) => listMatches(db, {}, i + 1)))
  const rows = pages.flatMap((page) => page.rows)
  expect(new Set(rows.map((row) => row.slug)).size).toBe(3532)
  expect(rows.filter((row) => !row.date)).toHaveLength(860 + 74)
  for (const [i, row] of rows.slice(1).entries()) {
    const before = rows[i]
    expect(before.seasonId).toBeGreaterThanOrEqual(row.seasonId)
    if (before.seasonId !== row.seasonId || !row.date) continue
    expect(before.date! >= row.date).toBe(true)
  }
})

test('las direcciones raras se ignoran', async () => {
  const options = await filterOptions(db)
  expect(options.temporadas).toHaveLength(93)
  expect(options.temporadas[0]).toBe('2025-26')
  expect(options.rivales).toHaveLength(193)
  expect(
    parseFilters(
      { temporada: '1950-51', rival: ['sevilla', 'betis'], campo: '', resultado: 'x' },
      options,
    ),
  ).toEqual({ filters: { rival: 'sevilla' }, page: 1 })
  for (const pagina of ['0', '-3', 'abc', '1.5', '', undefined]) {
    expect(parseFilters({ pagina }, options).page).toBe(1)
  }
  expect(parseFilters({ pagina: '3' }, options).page).toBe(3)
  expect(parseFilters({ campo: 'toString', resultado: 'constructor' }, options).filters).toEqual({})
})

test('cobertura', async () => {
  expect(await coverage(db)).toEqual([
    { group: 'Liga', from: '1928-29', to: '2025-26' },
    { group: 'Copa', from: '1925-26', to: '2024-25' },
    { group: 'Europa', from: '1964-65', to: '2024-25' },
    { group: 'Copa de la Liga', from: '1982-83', to: '1985-86' },
    { group: 'Supercopa', from: '2005-06', to: '2005-06' },
  ])
})

test('un partido completo', async () => {
  const m = (await matchDetail(db, '2025-26-liga-betis-athletic'))!
  expect(m.goals.map((g) => [g.name, g.kind, g.minute, g.added])).toEqual([
    ['Marc Bartra', 'own_goal', 60, null],
    ['Aitor Paredes', 'goal', 85, null],
    ['Cédric Bakambu', 'goal', 90, 7],
  ])
  expect(m.venue?.name).toBe('La Cartuja')
  expect(m.attendance).toBe(65222)
  expect(m.officials).toHaveLength(3)
  expect(m.lineups.home.filter((p) => p.starter)).toHaveLength(11)
  expect(m.previous?.slug).toBe('2025-26-liga-celta-betis')
  expect(m.next).toEqual({
    slug: '2025-26-liga-levante-betis',
    label: 'Levante - Betis',
    gap: false,
  })
})

test('la final de 2022', async () => {
  const m = (await matchDetail(db, '2021-22-copa-final-betis-valencia'))!
  expect(m).toMatchObject({
    neutral: true,
    extraTime: true,
    ninety: [1, 1],
    homePens: 5,
    awayPens: 4,
    result: 'draw',
    wonShootout: true,
  })
  expect(m.corrections).toHaveLength(1)
})

test('extremos y partidos que no están', async () => {
  expect((await matchDetail(db, '2012-13-liga-athletic-betis'))!.previous).toEqual({
    slug: '2011-12-liga-betis-barcelona',
    label: 'Betis - Barcelona',
    gap: false,
  })
  // Entre estos dos partidos de Copa está toda la Segunda de 1991-92, sin fechas.
  expect((await matchDetail(db, '1990-91-liga-betis-tenerife'))!.next?.gap).toBe(true)
  const undated = (await matchDetail(db, '1928-29-segunda-betis-alaves'))!
  expect(undated).toMatchObject({ date: null, previous: null, next: null })
  expect((await matchDetail(db, '2025-26-liga-betis-levante'))!.next).toBeNull()
  expect(await matchDetail(db, 'nada')).toBeNull()
  expect(await matchDetail(db, '2012-13-liga-celta-malaga')).toBeNull()
})

test('temporadas', async () => {
  const rows = await seasons(db)
  expect(rows).toHaveLength(93)
  expect(rows[0]).toMatchObject({ label: '1925-26', league: null })
  const leagues = withLeague(rows)
  expect(leagues).toHaveLength(88)
  expect(leagues[0].label).toBe('1928-29')
  const league = (label: string) => leagues.find((row) => row.label === label)!
  expect(league('2014-15').league).toEqual({ competitionId: 'segunda', position: 1, points: 84 })
  expect(league('1934-35').league).toEqual({ competitionId: 'liga', position: 1, points: 34 })
  expect(['1934-35', '1957-58', '2014-15'].map((label) => category(league(label)))).toEqual([
    'Primera',
    'su grupo de Segunda',
    'Segunda',
  ])
  const s = (await season(db, '2021-22'))!
  expect(s.row.league).toMatchObject({ position: 5, points: 65 })
  expect(s.table).toHaveLength(20)
  expect(s.matches).toHaveLength(56)
  expect(s.missing).toEqual([])
  expect((await season(db, '2025-26'))!.missing).toEqual(['Copa', 'Europa'])
  // En 1990-91 no jugó en Europa: no es un hueco del archivo.
  expect((await season(db, '1990-91'))!.missing).toEqual([])
  expect((await season(db, '1968-69'))!.missing).toEqual(['Copa'])
  expect(await season(db, '1947-48')).toMatchObject({
    row: { league: null },
    table: [],
    missing: ['Liga'],
  })
  expect(await season(db, '1950-51')).toBeNull()
})

test('en una temporada, cada competición va por rondas', async () => {
  const { matches } = (await season(db, '1996-97'))!
  const ids = matches.map((m) => m.competitionId)
  expect(ids.lastIndexOf('liga')).toBe(41)
  const cup = matches.slice(42)
  expect(cup.some((m) => !m.date)).toBe(true)
  const phases = cup.map((m) => PHASES.indexOf(m.phase as Phase))
  expect(phases).toEqual(phases.toSorted((a, b) => a - b))
  const europe = (await season(db, '2005-06'))!.matches.map((m) => m.competitionId)
  expect([...new Set(europe)]).toEqual([
    'liga',
    'copa',
    'champions-league',
    'copa-uefa',
    'supercopa',
  ])
})

test('rivales', async () => {
  const rows = await rivals(db)
  expect(rows).toHaveLength(193)
  expect(rows.slice(0, 2).map((r) => [r.id, r.played])).toEqual([
    ['sevilla', 145],
    ['valencia', 147],
  ])
  const valencia = (await rival(db, 'valencia'))!
  expect(numbers(valencia.total)).toEqual([147, 44, 32, 71, 182, 254])
  expect([valencia.home.played, valencia.away.played]).toEqual([73, 73])
  const sevilla = (await rival(db, 'sevilla'))!
  expect(sevilla.biggestWin?.slug).toBe('1979-80-liga-betis-sevilla')
  expect(sevilla.heaviestDefeat?.slug).toBe('1942-43-liga-sevilla-betis')
  expect(sevilla.byCompetition.map((c) => c.name)).toEqual([
    'Primera División',
    'Copa del Rey',
    'Segunda División',
    'Europa League',
  ])
  expect((await rival(db, 'hjk'))!.heaviestDefeat).toBeNull()
  expect(await rival(db, 'betis')).toBeNull()
  expect(await rival(db, 'nadie')).toBeNull()
})
