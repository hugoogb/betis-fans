import { expect, test } from 'vitest'
import correctionList from '@/data/corrections.json'
import { loadArchive } from '@/import/archive'
import { SOURCE_FILES } from '@/import/files'
import { NAMES } from '@/import/names'
import { normalise, phaseOf, type Correction } from '@/import/normalise'
import { readDetailed } from '@/import/read-detailed'
import { readResults } from '@/import/read-results'
import type { RawMatch, SourceFile } from '@/import/types'
import { openfootball } from './files'

const corrections = correctionList as Correction[]
const raw = SOURCE_FILES.map((file) => ({
  file,
  matches: (file.detailed ? readDetailed : readResults)(openfootball(file.path), file.path),
}))
const { matches } = loadArchive(corrections)
const bySlug = (slug: string) => matches.find((m) => m.slug === slug)!

const league = SOURCE_FILES.find((f) => f.detailed)!
const cup = SOURCE_FILES.find((f) => f.competition === 'copa')!
const qualifying = SOURCE_FILES.find((f) => f.qualifying)!
const betisAlaves = raw
  .find((r) => r.file === league)!
  .matches.find((m) => m.home === 'Real Betis' && m.away === 'Deportivo Alavés')!
const run = (changes: Partial<RawMatch>[], fixes: Correction[] = []) =>
  normalise(
    [{ file: league, matches: changes.map((c) => ({ ...betisAlaves, ...c })) }],
    NAMES,
    fixes,
  )
const correction = (changes: Partial<Correction>): Correction => ({
  match: '2025-26-liga-betis-alaves',
  field: 'homeGoals',
  value: 3,
  sourceUrl: 'https://example.com',
  recordedOn: '2026-12-22',
  ...changes,
})

test('un partido de 2025-26 queda completo', () => {
  expect(bySlug('2025-26-liga-betis-alaves')).toMatchObject({
    competition: 'liga',
    season: 2025,
    phase: 'league',
    matchday: 2,
    date: '2025-08-22',
    localTime: '21:30',
    kickoff: new Date('2025-08-22T19:30:00Z'),
    homeId: 'betis',
    awayId: 'alaves',
    venueId: 'la-cartuja',
    neutral: false,
    status: 'played',
    attendance: 54646,
    sourceRef: 'espana/2025-26/1-liga-full.txt:201',
  })
})

test('sin zona horaria se guarda la hora impresa, no el instante', () => {
  expect(bySlug('2012-13-liga-athletic-betis')).toMatchObject({
    localTime: '19:00',
    kickoff: null,
    venueId: null,
  })
})

test('el archivo completo', () => {
  expect(matches).toHaveLength(27788)
  const betis = matches.filter((m) => [m.homeId, m.awayId].includes('betis'))
  expect(betis).toHaveLength(3532)
  expect(matches.filter((m) => !['liga', 'segunda'].includes(m.competition))).toHaveLength(560)
  expect(new Set(matches.map((m) => m.slug)).size).toBe(27788)
})

test('ningún nombre impreso apunta a dos sitios', () => {
  for (const list of Object.values(NAMES)) {
    const printed = list.flatMap((entry) => entry.printed)
    expect(new Set(printed).size).toBe(printed.length)
    expect(new Set(list.map((entry) => entry.id)).size).toBe(list.length)
  }
})

test.each<[string, SourceFile, string]>([
  ['Gruppe G', cup, 'group'],
  ['Group C', cup, 'group'],
  ['Group, Matchday 1', cup, 'group'],
  ['League phase', cup, 'group'],
  ['Playoffs', cup, 'playoff'],
  ['Playoffs', qualifying, 'qualifying'],
  ['Round 1', cup, 'r1'],
  ['Round of 16', cup, 'r16'],
  ['Quarterfinals', cup, 'qf'],
  ['Semifinals', cup, 'sf'],
  ['Final', cup, 'final'],
  ['Matchday 1', league, 'league'],
  ['Regular Season - 1', league, 'league'],
])('la ronda %s', (round, file, phase) => {
  expect(phaseOf(round, file)).toBe(phase)
})

test('una ronda desconocida falla', () => {
  expect(() => phaseOf('Repechage', cup)).toThrow('Repechage')
})

test('los nombres desconocidos salen todos en un solo error', () => {
  const rename = (name: string) => ({
    ...betisAlaves.detail!,
    home: betisAlaves.detail!.home.map((p, i) => (i === 0 ? { ...p, name } : p)),
  })
  const attempt = () =>
    run([
      { away: 'Equipo Uno' },
      { away: 'Equipo Dos' },
      { away: 'Getafe CF', venue: 'Campo Nuevo, Soria' },
      { away: 'Elche CF', detail: rename('Fichaje NUEVO') },
    ])
  expect(attempt).toThrow(
    /Equipo Uno[^]*Equipo Dos[^]*Campo Nuevo, Soria[^]*Fichaje NUEVO|Equipo Uno[^]*Equipo Dos[^]*Fichaje NUEVO[^]*Campo Nuevo, Soria/,
  )
})

test('un archivo de copa sin partidos del Betis falla con su nombre', () => {
  const renamed = raw
    .find((r) => r.file === cup)!
    .matches.map((m) => ({
      ...m,
      home: m.home.replace('Real Betis', 'Betis Sevilla'),
      away: m.away.replace('Real Betis', 'Betis Sevilla'),
    }))
  expect(() => normalise([{ file: cup, matches: renamed }], NAMES, [])).toThrow(cup.path)
})

test('solo se exige conocer a los jugadores del Betis', () => {
  const event = { minute: 5, added: null, name: 'Rival NUEVO' }
  const withEvent = (side: 'home' | 'away', kind: 'own_goal' | 'yellow') => ({
    detail: { ...betisAlaves.detail!, events: [{ ...event, side, kind }] },
  })
  expect(run([withEvent('away', 'yellow')])).toHaveLength(1)
  // Un gol en propia puerta va en la lista del equipo que se beneficia.
  expect(run([withEvent('home', 'own_goal')])).toHaveLength(1)
  expect(() => run([withEvent('away', 'own_goal')])).toThrow('Rival NUEVO')
  expect(() => run([withEvent('home', 'yellow')])).toThrow('Rival NUEVO')
})

test('las finales corregidas son en campo neutral', () => {
  expect(bySlug('2021-22-copa-final-betis-valencia').neutral).toBe(true)
  expect(bySlug('2024-25-conference-league-final-betis-chelsea').neutral).toBe(true)
})

test('una tabla trae el campo neutral y los partidos sin fecha', () => {
  expect(bySlug('1976-77-copa-final-betis-athletic')).toMatchObject({
    date: '1977-06-25',
    neutral: true,
    source: 'rsssf',
    score: { goals: [2, 2], ninety: [1, 1], pens: [8, 7], extraTime: true },
  })
  expect(bySlug('1931-32-segunda-betis-atletico')).toMatchObject({
    date: null,
    kickoff: null,
    matchday: null,
    source: 'wikipedia',
  })
})

test('la fecha de un partido sin ella se puede corregir', () => {
  const [match] = run([{ date: null }], [correction({ field: 'date', value: '2025-08-23' })])
  expect(match).toMatchObject({ date: '2025-08-23', kickoff: null })
})

test('una ronda desconocida en una tabla falla', () => {
  expect(phaseOf('sf-replay', { ...cup, source: 'rsssf' })).toBe('sf-replay')
  expect(() => phaseOf('Semifinals', { ...cup, source: 'rsssf' })).toThrow('Semifinals')
})

test('una corrección de un partido que no existe falla', () => {
  expect(() => run([{}], [correction({ match: '1999-00-liga-betis-nadie' })])).toThrow(
    '1999-00-liga-betis-nadie',
  )
})

test('corrige los goles sin tocar los datos leídos', () => {
  const [match] = run([{}], [correction({})])
  expect(match.score!.goals).toEqual([3, 0])
  expect(betisAlaves.score!.goals).toEqual([1, 0])
})

test('al corregir la fecha se mueve también el instante', () => {
  const [match] = run([{}], [correction({ field: 'date', value: '2025-08-23' })])
  expect(match).toMatchObject({
    date: '2025-08-23',
    kickoff: new Date('2025-08-23T19:30:00Z'),
  })
})

test('corregir los goles de un partido sin marcador falla', () => {
  expect(() => run([{ score: null, detail: null }], [correction({})])).toThrow('marcador')
})

test('un estadio corregido tiene que existir', () => {
  expect(() => run([{}], [correction({ field: 'venue', value: 'narnia' })])).toThrow('narnia')
})
