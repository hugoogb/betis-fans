import { expect, test } from 'vitest'
import { readTable } from '@/import/read-table'

const HEADER = 'competition,season,phase,date,home,away,score,status,neutral,note'
const read = (...rows: string[]) => readTable([HEADER, ...rows, ''].join('\n'), 'rsssf', 'x.csv')

test('agrupa las filas por competición y temporada', () => {
  const groups = read(
    'copa,1976,final,1977-06-25,betis,athletic,8-7 pen. 2-2 a.e.t. (1-1),,yes,',
    'copa,1977,r16,,burgos,betis,3-2,awarded,,una nota',
    'copa,1976,sf,1977-06-11,espanyol,betis,1-0,,,',
  )
  expect(groups.map(({ file, matches }) => [file.season, matches.length])).toEqual([
    [1976, 2],
    [1977, 1],
  ])
  expect(groups[0].file).toMatchObject({ source: 'rsssf', path: 'x.csv', competition: 'copa' })
  expect(groups[0].matches[0]).toMatchObject({ line: 2, round: 'final', neutral: true })
  expect(groups[1].matches[0]).toMatchObject({ line: 3, date: null, awarded: true, neutral: false })
})

test('una fila con columnas de más o de menos falla con su línea', () => {
  expect(() => read('copa,1976,sf,,espanyol,betis,1-0,,,', 'copa,1976')).toThrow('x.csv:3')
  expect(() => read('copa,1976,sf,,espanyol,betis,1-0,,,una, dos')).toThrow('x.csv:2')
})

test('otra cabecera falla', () => {
  expect(() => readTable('a,b\n', 'rsssf', 'x.csv')).toThrow('x.csv')
})
