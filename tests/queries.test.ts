import { beforeAll, expect, test } from 'vitest'
import type { Database } from '@/db/types'
import { coverage, type Summary } from '@/lib/queries/common'
import {
  filterOptions,
  listMatches,
  matchDetail,
  parseFilters,
  type Filters,
} from '@/lib/queries/matches'
import { rival, rivals } from '@/lib/queries/rivals'
import { season, seasons } from '@/lib/queries/seasons'
import { createArchiveDb } from './archive-db'

let db: Database
beforeAll(async () => {
  db = await createArchiveDb()
})

const numbers = (s: Summary) => [s.played, s.won, s.drawn, s.lost, s.goalsFor, s.goalsAgainst]

test.each<[Filters, number[], number]>([
  [{}, [601, 245, 152, 204, 846, 810], 13],
  [{ temporada: '2021-22' }, [56, 29, 13, 14, 100, 63], 2],
  [{ temporada: '2021-22', competicion: 'copa' }, [8, 6, 2, 0, 21, 6], 1],
  [{ rival: 'sevilla' }, [27, 5, 9, 13, 29, 45], 1],
  [{ rival: 'sevilla', campo: 'casa' }, [14, 3, 7, 4, 17, 20], 1],
  [{ rival: 'sevilla', campo: 'fuera' }, [13, 2, 2, 9, 12, 25], 1],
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
  expect(await slugs({}, 13)).toEqual(['2012-13-liga-athletic-betis'])
  expect((await listMatches(db, {}, 999)).page).toBe(13)
  expect(await slugs({ campo: 'neutral' })).toHaveLength(2)
  expect(await slugs({ rival: 'sevilla', campo: 'fuera', resultado: 'ganado' })).toEqual([
    '2025-26-liga-sevilla-betis',
    '2017-18-liga-sevilla-betis',
  ])
})

test('las direcciones raras se ignoran', async () => {
  const options = await filterOptions(db)
  expect(options.temporadas).toHaveLength(14)
  expect(options.temporadas[0]).toBe('2025-26')
  expect(options.rivales).toHaveLength(76)
  expect(
    parseFilters(
      { temporada: '1990-91', rival: ['sevilla', 'betis'], campo: '', resultado: 'x' },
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
    { group: 'Liga', from: '2012-13', to: '2025-26' },
    { group: 'Copa', from: '2020-21', to: '2024-25' },
    { group: 'Europa', from: '2021-22', to: '2024-25' },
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
  expect(m.next).toEqual({ slug: '2025-26-liga-levante-betis', label: 'Levante - Betis' })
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
  expect((await matchDetail(db, '2012-13-liga-athletic-betis'))!.previous).toBeNull()
  expect((await matchDetail(db, '2025-26-liga-betis-levante'))!.next).toBeNull()
  expect(await matchDetail(db, 'nada')).toBeNull()
  expect(await matchDetail(db, '2012-13-liga-celta-malaga')).toBeNull()
})

test('temporadas', async () => {
  const rows = await seasons(db)
  expect(rows).toHaveLength(14)
  expect(rows[0].label).toBe('2012-13')
  expect(rows.find((row) => row.label === '2014-15')).toMatchObject({
    competitionId: 'segunda',
    position: 1,
    points: 84,
  })
  const s = (await season(db, '2021-22'))!
  expect(s.row).toMatchObject({ position: 5, points: 65 })
  expect(s.table).toHaveLength(20)
  expect(s.matches).toHaveLength(56)
  expect(s.matches[0].date! < s.matches[55].date!).toBe(true)
  expect(s.missing).toEqual([])
  expect((await season(db, '2025-26'))!.missing).toEqual(['Copa', 'Europa'])
  expect(await season(db, '1990-91')).toBeNull()
})

test('rivales', async () => {
  const rows = await rivals(db)
  expect(rows).toHaveLength(76)
  expect(rows.slice(0, 2).map((r) => [r.id, r.played])).toEqual([
    ['sevilla', 27],
    ['real-sociedad', 28],
  ])
  const valencia = (await rival(db, 'valencia'))!
  expect(numbers(valencia.total)).toEqual([27, 11, 8, 8, 39, 40])
  expect([valencia.home.played, valencia.away.played]).toEqual([13, 13])
  const sevilla = (await rival(db, 'sevilla'))!
  expect(sevilla.biggestWin?.slug).toBe('2017-18-liga-sevilla-betis')
  expect(sevilla.heaviestDefeat?.slug).toBe('2012-13-liga-sevilla-betis')
  expect(sevilla.byCompetition.map((c) => c.name)).toEqual(['LaLiga', 'Copa del Rey'])
  expect((await rival(db, 'zaragoza'))!.heaviestDefeat).toBeNull()
  expect(await rival(db, 'betis')).toBeNull()
  expect(await rival(db, 'nadie')).toBeNull()
})
