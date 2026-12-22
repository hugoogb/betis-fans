import { expect, test } from 'vitest'
import { readDetailed } from '@/import/read-detailed'
import type { RawPlayer } from '@/import/types'
import { openfootball } from './files'

const path = 'espana/2025-26/1-liga-full.txt'
const matches = readDetailed(openfootball(path), path)
const find = (home: string, away: string) =>
  matches.find((m) => m.home === home && m.away === away)!
const player = (players: RawPlayer[], name: string) => players.find((p) => p.name === name)

const block = (homeLineup: string, goals = '', score = '0-0') => `
# Dates    Fri Aug 15 2025 - Sun May 24 2026 (282d)
▪ Regular Season - 2
Fri Aug 22 21:30 UTC+2 @ Estadio, Seville, Att: 54646
  Real Betis v Getafe CF  ${score}${goals}

Real Betis: ${homeLineup}

Getafe CF: David SORIA

Refs: Ana
`

test('lee los 380 partidos completos', () => {
  expect(matches).toHaveLength(380)
  for (const m of matches) {
    expect(m.detail!.home.filter((p) => p.starter)).toHaveLength(11)
    expect(m.detail!.away.filter((p) => p.starter)).toHaveLength(11)
    const goals = m.detail!.events.filter((e) => ['goal', 'penalty', 'own_goal'].includes(e.kind))
    expect(goals.filter((g) => g.side === 'home')).toHaveLength(m.score!.goals[0])
    expect(goals.filter((g) => g.side === 'away')).toHaveLength(m.score!.goals[1])
  }
})

test('lee la ficha del Betis-Alavés', () => {
  const match = find('Real Betis', 'Deportivo Alavés')
  expect(match).toMatchObject({
    line: 201,
    round: 'Regular Season - 2',
    date: '2025-08-22',
    time: '21:30',
    utcOffset: 2,
    venue: 'Estadio La Cartuja de Sevilla, Seville',
    attendance: 54646,
    score: { goals: [1, 0], halfTime: [1, 0] },
  })
  const { home, events, officials } = match.detail!
  expect(player(home, 'Pau López')).toMatchObject({ line: 1, captain: false })
  expect(player(home, 'Marc BARTRA')).toMatchObject({ starter: true, captain: true, line: 2 })
  expect(player(home, 'Junior FIRPO')).toMatchObject({ onMinute: null, offMinute: 71 })
  expect(player(home, 'Ricardo RODRIGUEZ')).toEqual({
    name: 'Ricardo RODRIGUEZ',
    starter: false,
    line: null,
    captain: false,
    onMinute: 71,
    offMinute: null,
  })
  const loCelso = { side: 'home', added: null, name: 'Giovani Lo Celso' }
  expect(events).toContainEqual({ ...loCelso, kind: 'goal', minute: 16 })
  expect(events).toContainEqual({ ...loCelso, kind: 'yellow', minute: 46 })
  expect(officials).toEqual([
    'Miguel Ángel Ortiz Arias',
    'José Antonio Garrido Romero',
    'Guillermo Santiago Sacristán',
  ])
})

test('un gol en propia puerta cuenta para el rival', () => {
  const { events } = find('Real Betis', 'Athletic Club').detail!
  expect(events).toContainEqual({
    side: 'home',
    kind: 'goal',
    minute: 90,
    added: 7,
    name: 'Cedric BAKAMBU',
  })
  expect(events).toContainEqual({
    side: 'away',
    kind: 'own_goal',
    minute: 60,
    added: null,
    name: 'Marc BARTRA',
  })
})

test('dos goles del mismo jugador', () => {
  const { events } = find('Sevilla', 'Getafe CF').detail!
  const goals = events.filter((e) => e.name === 'Adrián Liso' && e.kind === 'goal')
  expect(goals.map((g) => [g.side, g.minute])).toEqual([
    ['away', 15],
    ['away', 51],
  ])
})

test('una segunda amarilla no es una roja directa', () => {
  const { events } = find('RCD Mallorca', 'Barcelona').detail!
  const cards = events.filter((e) => e.side === 'home' && !['goal', 'yellow'].includes(e.kind))
  expect(cards.map((e) => [e.kind, e.name, e.minute])).toEqual([
    ['second_yellow', 'Manu Morlanes', 33],
    ['red', 'Vedat Muriqi', 39],
  ])
})

test('un suplente también puede ser sustituido', () => {
  const text = block("Pau López - Natan (45' Junior FIRPO (89'\n      Ricardo RODRIGUEZ))")
  const [match] = readDetailed(text, 'x.txt')
  expect(match.detail!.home).toMatchObject([
    { name: 'Pau López', offMinute: null },
    { name: 'Natan', starter: true, line: 2, offMinute: 45 },
    { name: 'Junior FIRPO', starter: false, onMinute: 45, offMinute: 89 },
    { name: 'Ricardo RODRIGUEZ', starter: false, onMinute: 89, offMinute: null },
  ])
})

test('ningún nombre arrastra restos del formato', () => {
  const names = matches.flatMap(({ detail }) =>
    [...detail!.home, ...detail!.away, ...detail!.events].map((x) => x.name),
  )
  expect(names.filter((name) => /[()[\]\n\d',;]|\s{2}| - |^\s|\s$/.test(name))).toEqual([])
})

test.each([
  ['una tarjeta desconocida', block("Pau López\n    Green: Pau López 5'")],
  ['una alineación sin cerrar', block("Pau López (45' Natan")],
  ['un gol sin equipo claro', block('Pau López', "\n     (Natan 5')", '1-1')],
])('falla con %s y dice dónde', (_, text) => {
  expect(() => readDetailed(text, 'x.txt')).toThrow('x.txt:5')
})

test('un archivo vacío dice cuál es', () => {
  expect(() => readDetailed('', 'x.txt')).toThrow('x.txt')
})
