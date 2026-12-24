import { expect, test } from 'vitest'
import { SOURCE_FILES } from '@/import/files'
import type { FinalMatch } from '@/import/normalise'
import { readDetailed } from '@/import/read-detailed'
import { readResults } from '@/import/read-results'
import type { RawMatch, SourceFile } from '@/import/types'
import { validate } from '@/import/validate'
import { openfootball } from './files'

const read = (path: string) => {
  const file = SOURCE_FILES.find((f) => f.path === path)!
  const reader = file.detailed ? readDetailed : readResults
  return { file, matches: reader(openfootball(path), path) }
}
const primera = read('espana/2012-13/1-liga.txt')
const segunda = read('espana/2014-15/2-liga2.txt')
const detailed = read('espana/2025-26/1-liga-full.txt')

const withFirst = (
  { file, matches }: { file: SourceFile; matches: RawMatch[] },
  change: (match: RawMatch) => RawMatch,
) => ({ file, matches: matches.map((m, i) => (i === 0 ? change(m) : m)) })

const badGoals = withFirst(detailed, (m) => ({ ...m, score: { ...m.score!, goals: [9, 9] } }))

test('los archivos reales pasan', () => {
  expect(() => validate([primera, segunda, detailed], [])).not.toThrow()
})

test('un archivo que se lee vacío falla con su nombre', () => {
  const cup = SOURCE_FILES.find((f) => f.competition === 'copa')!
  expect(() => validate([{ file: cup, matches: [] }], [])).toThrow(cup.path)
})

test.each([
  ['Primera', primera, 380],
  ['Segunda', segunda, 462],
])('una liga de %s sin un partido falla', (_, { file, matches }, expected) => {
  const attempt = () => validate([{ file, matches: matches.slice(1) }], [])
  expect(attempt).toThrow(`${file.path}: ${expected - 1} partidos, se esperaban ${expected}`)
})

test('los goles tienen que sumar el marcador', () => {
  expect(() => validate([badGoals], [])).toThrow('espana/2025-26/1-liga-full.txt:9')
})

test('una alineación tiene once titulares', () => {
  const short = withFirst(detailed, (m) => ({
    ...m,
    detail: { ...m.detail!, away: m.detail!.away.slice(1) },
  }))
  expect(() => validate([short], [])).toThrow(/1-liga-full\.txt:9: .*10 titulares/)
})

test('una fecha corregida no puede salirse de la temporada', () => {
  const match = { slug: '2012-13-liga-betis-x', season: 2012, date: '2031-01-05' } as FinalMatch
  expect(() => validate([primera], [match])).toThrow('2012-13-liga-betis-x')
})

test('un partido sin fecha pasa', () => {
  const match = { slug: '1931-32-segunda-betis-x', season: 1931, date: null } as FinalMatch
  expect(() => validate([primera], [match])).not.toThrow()
})

test('varios problemas salen en un solo error', () => {
  const short = { file: primera.file, matches: primera.matches.slice(1) }
  expect(() => validate([short, badGoals], [])).toThrow(/2012-13[^]*2025-26/)
})
