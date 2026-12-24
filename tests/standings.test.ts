import { expect, test } from 'vitest'
import { loadArchive } from '@/import/archive'
import { isLeague, type FinalMatch } from '@/import/normalise'
import { standings } from '@/import/standings'

const matches = loadArchive().matches.filter(isLeague)
const ofSeason = (season: number) => matches.filter((m) => m.season === season)
const rowFor = (season: number, teamId: string, list = ofSeason(season)) =>
  standings(list).find((row) => row.teamId === teamId)

test.each([
  [1928, 6, 18],
  [1931, 1, 21],
  [1932, 5, 17],
  [1934, 1, 34],
  [1939, 11, 16],
  [1941, 1, 20],
  [1946, 14, 20],
  [1955, 2, 36],
  [1957, 1, 42],
  [1963, 3, 37],
  [1973, 1, 51],
  [1979, 5, 36],
  [1986, 9, 45],
  [1990, 20, 25],
  [1994, 3, 46],
  [1995, 8, 62],
  [1996, 4, 77],
  [2004, 4, 62],
  [2009, 4, 71],
  [2010, 1, 83],
  [2011, 13, 47],
  [2012, 7, 56],
  [2013, 20, 25],
  [2014, 1, 84],
  [2015, 10, 45],
  [2016, 15, 39],
  [2017, 6, 60],
  [2018, 10, 50],
  [2019, 15, 41],
  [2020, 6, 61],
  [2021, 5, 65],
  [2022, 6, 60],
  [2023, 7, 57],
  [2024, 6, 60],
  [2025, 5, 60],
])('el Betis de %i acaba %iº con %i puntos', (season, position, points) => {
  expect(rowFor(season, 'betis')).toMatchObject({ position, points, complete: true })
})

test('en 2018-19 el Getafe acaba quinto por delante del Sevilla', () => {
  expect(rowFor(2018, 'getafe')).toMatchObject({ position: 5, points: 59 })
  expect(rowFor(2018, 'sevilla')).toMatchObject({ position: 6, points: 59 })
})

test('resta los puntos de sanción', () => {
  expect(rowFor(1979, 'salamanca')).toMatchObject({ won: 13, drawn: 8, points: 32 })
  expect(rowFor(2003, 'racing')).toMatchObject({ won: 11, drawn: 10, points: 42 })
})

test('la segunda fase cuenta y la promoción no', () => {
  expect(rowFor(1986, 'betis')).toMatchObject({ played: 44 })
  expect(rowFor(1955, 'betis')).toMatchObject({ played: 30 })
})

test('un equipo que no está en la clasificación publicada falla', () => {
  const renamed = ofSeason(1934).map((m) => (m.homeId === 'arenas' ? { ...m, homeId: 'x' } : m))
  expect(() => standings(renamed)).toThrow('x')
})

test('una fila completa', () => {
  const row = rowFor(2025, 'betis')!
  expect(row.won + row.drawn + row.lost).toBe(38)
  expect(row.played).toBe(38)
  expect(row.won * 3 + row.drawn).toBe(row.points)
  const table = standings(ofSeason(2025))
  expect(table.map((r) => r.position)).toEqual(table.map((_, i) => i + 1))
  const sum = (key: 'goalsFor' | 'goalsAgainst') => table.reduce((n, r) => n + r[key], 0)
  expect(sum('goalsFor')).toBe(sum('goalsAgainst'))
})

test('sin acabar la liga manda la diferencia general', () => {
  const unfinished = ofSeason(2018).filter((m) => m.slug !== '2018-19-liga-betis-huesca')
  expect(unfinished).toHaveLength(379)
  expect(standings(unfinished).every((row) => !row.complete)).toBe(true)
  expect(rowFor(2018, 'sevilla', unfinished)).toMatchObject({ position: 5, points: 59 })
  expect(rowFor(2018, 'getafe', unfinished)).toMatchObject({ position: 6, points: 59 })
})

const invented = (homeId: string, awayId: string, changes: Partial<FinalMatch>): FinalMatch => ({
  ...matches[0],
  homeId,
  awayId,
  ...changes,
})

test('cuenta los partidos de despacho y no los que faltan por jugar', () => {
  const score = { ...matches[0].score!, goals: [3, 0] as [number, number] }
  const table = standings([
    invented('a', 'b', { status: 'awarded', score }),
    invented('b', 'a', { status: 'scheduled', score: null }),
  ])
  expect(table).toEqual([
    {
      teamId: 'a',
      position: 1,
      played: 1,
      won: 1,
      drawn: 0,
      lost: 0,
      goalsFor: 3,
      goalsAgainst: 0,
      points: 3,
      complete: false,
    },
    expect.objectContaining({ teamId: 'b', position: 2, played: 1, lost: 1, points: 0 }),
  ])
})
