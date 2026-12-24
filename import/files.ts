import type { CompetitionId, SourceFile, SourceId } from './types'

export const seasonLabel = (season: number) =>
  `${season}-${String((season + 1) % 100).padStart(2, '0')}`

const file = (
  folder: string,
  season: number,
  name: string,
  competition: CompetitionId,
  flags: Partial<Pick<SourceFile, 'qualifying' | 'detailed'>> = {},
): SourceFile => ({
  source: 'openfootball',
  path: `${folder}/${seasonLabel(season)}/${name}.txt`,
  competition,
  season,
  qualifying: false,
  detailed: false,
  ...flags,
})

const PRIMERA = [2012, 2013, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024]
const COPA = [2020, 2021, 2022, 2023, 2024]
const EUROPE = 'champions-league'

export const SOURCE_FILES: SourceFile[] = [
  ...PRIMERA.map((season) => file('espana', season, '1-liga', 'liga')),
  file('espana', 2025, '1-liga-full', 'liga', { detailed: true }),
  file('espana', 2014, '2-liga2', 'segunda'),
  ...COPA.map((season) => file('espana', season, 'cup', 'copa')),
  file(EUROPE, 2021, 'el', 'europa-league'),
  file(EUROPE, 2022, 'el', 'europa-league'),
  file(EUROPE, 2023, 'el', 'europa-league'),
  file(EUROPE, 2023, 'conf', 'conference-league'),
  file(EUROPE, 2024, 'conf', 'conference-league'),
  file(EUROPE, 2024, 'confq', 'conference-league', { qualifying: true }),
]

export const TABLE_FILES: { source: SourceId; path: string }[] = [
  { source: 'schochastics', path: 'liga.csv' },
  { source: 'schochastics', path: 'europa.csv' },
  { source: 'wikipedia', path: 'segunda.csv' },
  { source: 'rsssf', path: 'copa.csv' },
]
