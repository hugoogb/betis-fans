import { seasonLabel } from './files'
import { personId, teamId, venueId, type Names } from './names'
import type {
  CompetitionId,
  RawDetail,
  RawEvent,
  RawMatch,
  Score,
  Side,
  SourceFile,
  SourceId,
} from './types'

const PHASES = [
  'league',
  'second-phase',
  'promotion',
  'qualifying',
  'group',
  'playoff',
  'r1',
  'r1-replay',
  'r2',
  'r2-replay',
  'r3',
  'r4',
  'r5',
  'r32',
  'r32-replay',
  'r16',
  'r16-replay',
  'qf',
  'qf-replay',
  'sf',
  'sf-replay',
  'final',
] as const

export type Phase = (typeof PHASES)[number]

export type CorrectionField =
  'neutral' | 'venue' | 'date' | 'attendance' | 'homeGoals' | 'awayGoals'

export type Correction = {
  match: string
  field: CorrectionField
  value: string | number | boolean
  sourceUrl: string
  recordedOn: string
  note?: string
}

export type FinalMatch = {
  slug: string
  competition: CompetitionId
  season: number
  phase: Phase
  matchday: number | null
  date: string | null
  localTime: string | null
  kickoff: Date | null
  homeId: string
  awayId: string
  venueId: string | null
  neutral: boolean
  status: 'scheduled' | 'played' | 'awarded'
  score: Score | null
  attendance: number | null
  detail: RawDetail | null
  source: SourceId
  sourceRef: string
}

export const BETIS = 'betis'
const LEAGUE_ROUND = /^(?:Matchday|Regular Season -) (\d+)$/
const CUP_ROUNDS: [RegExp, Phase][] = [
  [/^(?:Group|Gruppe)\b/, 'group'],
  [/^League phase$/, 'group'],
  [/^Playoffs$/, 'playoff'],
  [/^Round 1$/, 'r1'],
  [/^Round 2$/, 'r2'],
  [/^Round 3$/, 'r3'],
  [/^Round of 16$/, 'r16'],
  [/^Quarterfinals$/, 'qf'],
  [/^Semifinals$/, 'sf'],
  [/^Final$/, 'final'],
]

export const isLeague = ({ competition }: { competition: CompetitionId }) =>
  competition === 'liga' || competition === 'segunda'

export function phaseOf(round: string, file: SourceFile): Phase {
  if (file.qualifying) return 'qualifying'
  const phase =
    file.source !== 'openfootball'
      ? PHASES.find((known) => known === round)
      : isLeague(file)
        ? LEAGUE_ROUND.test(round) && 'league'
        : CUP_ROUNDS.find(([pattern]) => pattern.test(round))?.[1]
  if (!phase) throw new Error(`Ronda desconocida en ${file.path}: "${round}"`)
  return phase
}

// Un gol en propia puerta está en la lista del rival de quien lo marca.
export const isAuthorFrom = (side: Side, event: RawEvent) =>
  (event.kind === 'own_goal') !== (event.side === side)

function betisPlayers({ detail }: RawMatch, side: Side): string[] {
  if (!detail) return []
  const own = detail.events.filter((event) => isAuthorFrom(side, event))
  return [...detail[side], ...own].map((x) => x.name)
}

function missingNames(matches: RawMatch[], names: Names): string[] {
  const missing = new Set<string>()
  for (const match of matches) {
    for (const team of [match.home, match.away]) {
      if (!teamId(names, team)) missing.add(`equipo: ${team}`)
    }
    if (match.venue && !venueId(names, match.venue)) missing.add(`estadio: ${match.venue}`)
    for (const side of ['home', 'away'] as const) {
      if (teamId(names, match[side]) !== BETIS) continue
      for (const player of betisPlayers(match, side)) {
        if (!personId(names, player)) missing.add(`jugador: ${player}`)
      }
    }
  }
  return [...missing]
}

function instant(date: string | null, time: string | null, utcOffset: number | null): Date | null {
  if (!date || !time || utcOffset === null) return null
  const kickoff = new Date(`${date}T${time}:00Z`)
  kickoff.setUTCHours(kickoff.getUTCHours() - utcOffset)
  return kickoff
}

function toFinal(raw: RawMatch, file: SourceFile, names: Names): FinalMatch {
  const homeId = teamId(names, raw.home)!
  const awayId = teamId(names, raw.away)!
  const phase = phaseOf(raw.round, file)
  const matchday = LEAGUE_ROUND.exec(raw.round)?.[1]
  const played = raw.awarded ? 'awarded' : 'played'
  return {
    slug: [
      seasonLabel(file.season),
      file.competition,
      ...(phase === 'league' ? [] : [phase]),
      homeId,
      awayId,
    ].join('-'),
    competition: file.competition,
    season: file.season,
    phase,
    matchday: matchday ? Number(matchday) : null,
    date: raw.date,
    localTime: raw.time,
    kickoff: instant(raw.date, raw.time, raw.utcOffset),
    homeId,
    awayId,
    venueId: raw.venue && venueId(names, raw.venue)!,
    neutral: raw.neutral ?? false,
    status: raw.score ? played : 'scheduled',
    score: raw.score,
    attendance: raw.attendance,
    detail: raw.detail,
    source: file.source,
    sourceRef: `${raw.file}:${raw.line}`,
  }
}

function withGoals(match: FinalMatch, index: 0 | 1, value: number): FinalMatch {
  if (!match.score) throw new Error(`No hay marcador que corregir en ${match.slug}`)
  const goals: Score['goals'] = [...match.score.goals]
  goals[index] = value
  return { ...match, score: { ...match.score, goals } }
}

function correct(match: FinalMatch, { field, value }: Correction, names: Names): FinalMatch {
  switch (field) {
    case 'homeGoals':
      return withGoals(match, 0, value as number)
    case 'awayGoals':
      return withGoals(match, 1, value as number)
    case 'neutral':
      return { ...match, neutral: value as boolean }
    case 'attendance':
      return { ...match, attendance: value as number }
    case 'venue':
      if (!names.venues.some((venue) => venue.id === value)) {
        throw new Error(`Estadio desconocido en la corrección de ${match.slug}: ${value}`)
      }
      return { ...match, venueId: value as string }
    case 'date': {
      const date = value as string
      if (!match.date || !match.kickoff) return { ...match, date }
      const moved = Date.parse(date) - Date.parse(match.date)
      return { ...match, date, kickoff: new Date(match.kickoff.getTime() + moved) }
    }
    default:
      throw new Error(`Campo desconocido en la corrección de ${match.slug}: ${field}`)
  }
}

export function normalise(
  raw: { file: SourceFile; matches: RawMatch[] }[],
  names: Names,
  corrections: Correction[],
): FinalMatch[] {
  const wanted = raw.map(({ file, matches }) => ({
    file,
    matches: isLeague(file)
      ? matches
      : matches.filter((m) => [m.home, m.away].some((team) => teamId(names, team) === BETIS)),
  }))

  // Cada archivo está en la lista porque juega el Betis: si no sale, ha cambiado su nombre.
  const without = wanted.filter(({ matches }) => matches.length === 0)
  if (without.length) {
    const paths = without.map(({ file }) => file.path)
    throw new Error(`Archivos sin partidos del Betis:\n${paths.join('\n')}`)
  }

  const missing = missingNames(
    wanted.flatMap(({ matches }) => matches),
    names,
  )
  if (missing.length) throw new Error(`Nombres desconocidos:\n${missing.join('\n')}`)

  const result = new Map<string, FinalMatch>()
  for (const { file, matches } of wanted) {
    for (const match of matches) {
      const final = toFinal(match, file, names)
      const previous = result.get(final.slug)
      if (previous) {
        throw new Error(
          `Partido repetido: ${final.slug} (${previous.sourceRef} y ${final.sourceRef})`,
        )
      }
      result.set(final.slug, final)
    }
  }

  for (const correction of corrections) {
    const match = result.get(correction.match)
    if (!match) throw new Error(`Corrección de un partido que no existe: ${correction.match}`)
    result.set(match.slug, correct(match, correction, names))
  }
  return [...result.values()]
}
