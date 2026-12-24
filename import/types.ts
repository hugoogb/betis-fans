export type CompetitionId =
  | 'liga'
  | 'segunda'
  | 'copa'
  | 'copa-liga'
  | 'supercopa'
  | 'champions-league'
  | 'copa-uefa'
  | 'recopa'
  | 'copa-ferias'
  | 'europa-league'
  | 'conference-league'

export type SourceId = 'openfootball' | 'schochastics' | 'wikipedia' | 'rsssf'

export type SourceFile = {
  source: SourceId
  path: string
  competition: CompetitionId
  season: number
  qualifying: boolean
  detailed: boolean
}

export type Pair = [home: number, away: number]

export type Score = {
  goals: Pair
  halfTime: Pair | null
  ninety: Pair | null
  pens: Pair | null
  extraTime: boolean
}

export type Side = 'home' | 'away'

export type RawEvent = {
  side: Side
  kind: 'goal' | 'penalty' | 'own_goal' | 'yellow' | 'second_yellow' | 'red'
  minute: number
  added: number | null
  name: string
}

export type RawPlayer = {
  name: string
  starter: boolean
  line: number | null
  captain: boolean
  onMinute: number | null
  offMinute: number | null
}

export type RawDetail = {
  events: RawEvent[]
  home: RawPlayer[]
  away: RawPlayer[]
  officials: string[]
}

export type RawMatch = {
  file: string
  line: number
  round: string
  date: string | null
  time: string | null
  utcOffset: number | null
  home: string
  away: string
  score: Score | null
  awarded: boolean
  neutral?: boolean
  venue: string | null
  attendance: number | null
  detail: RawDetail | null
}
