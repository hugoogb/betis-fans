import { expect, test } from 'vitest'
import { fechaCorta, fechaLarga, frase, minuto, nombreFase, nombreLegible } from '@/lib/texto'

test('fechas', () => {
  expect(fechaLarga('2022-04-23')).toBe('23 de abril de 2022')
  expect(fechaLarga('2021-12-01')).toBe('1 de diciembre de 2021')
  expect(fechaCorta('2022-04-23')).toBe('23 abr 2022')
  expect(fechaCorta('2025-09-14')).toBe('14 sep 2025')
})

test('minutos y listas', () => {
  expect(minuto(16, null)).toBe("16'")
  expect(minuto(90, 7)).toBe("90+7'")
  expect(frase(['Liga'])).toBe('Liga')
  expect(frase(['Liga', 'Copa'])).toBe('Liga y Copa')
  expect(frase(['Liga', 'Copa', 'Europa'])).toBe('Liga, Copa y Europa')
})

test.each([
  ['league', 2, 'Jornada 2'],
  ['qualifying', null, 'Previa'],
  ['group', null, 'Fase de grupos'],
  ['playoff', null, 'Eliminatoria previa a octavos'],
  ['r1', null, 'Primera ronda'],
  ['r2', null, 'Segunda ronda'],
  ['r3', null, 'Dieciseisavos'],
  ['r16', null, 'Octavos'],
  ['qf', null, 'Cuartos'],
  ['sf', null, 'Semifinal'],
  ['final', null, 'Final'],
])('fase %s', (phase, matchday, text) => {
  expect(nombreFase(phase, matchday)).toBe(text)
})

test('una fase desconocida es un error', () => {
  expect(() => nombreFase('otra', null)).toThrow('otra')
})

test.each([
  ['Aitor PAREDES', 'Aitor Paredes'],
  ['Jorge DE FRUTOS', 'Jorge de Frutos'],
  ['Adrian DE LA FUENTE', 'Adrian de la Fuente'],
  ['Omar EL HILALI', 'Omar El Hilali'],
  ['Trent ALEXANDER-ARNOLD', 'Trent Alexander-Arnold'],
  ['Yuri Berchiche', 'Yuri Berchiche'],
])('nombre %s', (printed, readable) => {
  expect(nombreLegible(printed)).toBe(readable)
})
