import { expect, test } from 'vitest'
import { resolveDate, seasonRange } from '@/import/dates'

const season2019 = '# Date       Fri Aug 16 2019 - Sun Jul 19 2020 (338d)'

test('julio de 2020 es de la temporada 2019-20', () => {
  expect(resolveDate(seasonRange(season2019, 'x.txt'), 'Sun', 'Jul', 19)).toBe('2020-07-19')
})

test('el año puede aparecer una sola vez', () => {
  const range = seasonRange('# Date       Wed Jul 10 - Thu Aug 29 2024 (50d)', 'x.txt')
  expect(resolveDate(range, 'Thu', 'Aug', 22)).toBe('2024-08-22')
})

test('falla si el día de la semana no cuadra', () => {
  expect(() => resolveDate(seasonRange(season2019, 'x.txt'), 'Mon', 'Jul', 19)).toThrow('Fecha')
})

test('falla si la fecha queda fuera de la temporada', () => {
  expect(() => resolveDate(seasonRange(season2019, 'x.txt'), 'Sat', 'Aug', 1)).toThrow('Fecha')
})

test('falla si el archivo no trae fechas de temporada', () => {
  expect(() => seasonRange('= Liga', 'x.txt')).toThrow('fechas')
})
