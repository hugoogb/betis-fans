import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { SOURCE_FILES } from '@/import/files'
import { readResults } from '@/import/read-results'
import { openfootball } from './files'

const read = (path: string) => readResults(openfootball(path), path)
const header =
  '# Date       Fri Aug 17 2018 - Sun Jun 9 2019 (296d)\n▪ Matchday 20\n  Sat Jan 5 2019\n'

test('lee una liga completa', () => {
  const matches = read('espana/2012-13/1-liga.txt')
  expect(matches).toHaveLength(380)
  const index = matches.findIndex((m) => m.home === 'Athletic Club' && m.away === 'Real Betis')
  expect(matches[index]).toMatchObject({
    file: 'espana/2012-13/1-liga.txt',
    line: 15,
    round: 'Matchday 1',
    date: '2012-08-19',
    time: '19:00',
    utcOffset: null,
    score: { goals: [3, 5], halfTime: [0, 3] },
    awarded: false,
    venue: null,
    attendance: null,
    detail: null,
  })
  expect(matches[index + 1]).toMatchObject({
    home: 'Real Madrid',
    away: 'Valencia CF',
    time: null,
    score: { goals: [1, 1] },
  })
})

test('lee la final de Copa de 2022 con el marcador en medio', () => {
  const matches = read('espana/2021-22/cup.txt')
  expect(matches).toHaveLength(127)
  expect(matches.at(-1)).toMatchObject({
    round: 'Final',
    date: '2022-04-23',
    time: '22:00',
    home: 'Real Betis',
    away: 'Valencia CF',
    score: { goals: [1, 1], pens: [5, 4], extraTime: true },
  })
})

test('lee una previa europea', () => {
  const found = read('champions-league/2024-25/confq.txt').find(
    (m) => m.away === 'Real Betis (ESP)',
  )
  expect(found).toMatchObject({
    home: 'Kryvbas Kryvyi Rih (UKR)',
    date: '2024-08-22',
    score: { goals: [0, 2] },
  })
})

test('marca los partidos decididos en los despachos', () => {
  const [match] = readResults(`${header}    CF Reus  v Elche CF   0-1    [awarded]\n`, 'x.txt')
  expect(match).toMatchObject({ awarded: true, away: 'Elche CF', score: { goals: [0, 1] } })
})

test('la marca de despachos vale también con el marcador en medio', () => {
  const [match] = readResults(`${header}    Arosa SC   0-3   Granada CF      [awarded]\n`, 'x.txt')
  expect(match).toMatchObject({ away: 'Granada CF', awarded: true, score: { goals: [0, 3] } })
})

test('una marca desconocida falla', () => {
  const text = `${header}    Real Betis  v Elche CF   1-0   [abandoned]\n`
  expect(() => readResults(text, 'x.txt')).toThrow('x.txt:4')
})

test('un partido sin jugar no tiene marcador', () => {
  const [match] = readResults(`${header}    18:30  Real Betis     v CA Osasuna\n`, 'x.txt')
  expect(match).toMatchObject({ home: 'Real Betis', away: 'CA Osasuna', score: null })
})

test('un partido cancelado no ensucia el nombre del rival', () => {
  const [match] = readResults(`${header}    Real Betis  v Elche CF         [cancelled]\n`, 'x.txt')
  expect(match).toMatchObject({ home: 'Real Betis', away: 'Elche CF', score: null })
})

test('una línea desconocida falla y dice dónde', () => {
  expect(() => readResults(`${header}    Real Betis 2-1? Elche CF\n`, 'x.txt')).toThrow('x.txt:4')
})

test('la lista de archivos existe y está completa', () => {
  expect(SOURCE_FILES).toHaveLength(25)
  expect(SOURCE_FILES.filter((f) => !existsSync(`data/openfootball/${f.path}`))).toEqual([])
  expect(SOURCE_FILES.filter((f) => f.qualifying).map((f) => f.path)).toEqual([
    'champions-league/2024-25/confq.txt',
  ])
  expect(SOURCE_FILES.filter((f) => f.detailed).map((f) => f.path)).toEqual([
    'espana/2025-26/1-liga-full.txt',
  ])
})

test.each([
  ['vacío', ''],
  ['sin fechas de temporada', header.replace('# Date', '# Fecha')],
])('un archivo %s dice cuál es', (_, text) => {
  expect(() => readResults(text, 'x.txt')).toThrow('x.txt')
})
