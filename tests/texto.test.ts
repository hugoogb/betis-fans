import { expect, test } from 'vitest'
import { PHASES } from '@/import/phases'
import {
  competicionYFase,
  fechaCorta,
  fechaLarga,
  frase,
  minuto,
  nombreFase,
  nombreLegible,
} from '@/lib/texto'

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

const ronda = (phase: string, competitionId = 'copa', seasonId = 1980) => ({
  competition: 'Copa del Rey',
  competitionId,
  seasonId,
  phase,
  matchday: null,
})

test('todas las fases tienen nombre', () => {
  for (const phase of PHASES.filter((known) => known !== 'league')) {
    expect(nombreFase(ronda(phase))).toMatch(/^[A-Z]/)
  }
  expect(() => nombreFase(ronda('otra'))).toThrow('otra')
})

test('la jornada solo se dice si se sabe', () => {
  const league = { ...ronda('league', 'liga'), competition: 'Primera División' }
  expect(competicionYFase({ ...league, matchday: 2 })).toBe('Primera División, jornada 2')
  expect(competicionYFase(league)).toBe('Primera División')
})

test('una misma ronda no se llama igual en todas las épocas', () => {
  expect(nombreFase(ronda('r3', 'copa', 2021))).toBe('Dieciseisavos')
  expect(nombreFase(ronda('r3', 'copa', 1980))).toBe('Tercera ronda')
  expect(nombreFase(ronda('r3', 'copa-uefa', 1995))).toBe('Tercera ronda')
  expect(nombreFase(ronda('playoff', 'copa', 1925))).toBe('Desempate de grupo')
  expect(nombreFase(ronda('playoff', 'europa-league', 2021))).toBe('Eliminatoria previa a octavos')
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
