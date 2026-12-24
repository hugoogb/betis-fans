import { parseScore } from './score'
import type { CompetitionId, RawMatch, SourceFile, SourceId } from './types'

const HEADER = 'competition,season,phase,date,home,away,score,status,neutral,note'
const COLUMNS = HEADER.split(',').length

type Group = { file: SourceFile; matches: RawMatch[] }

// Una tabla lleva muchas temporadas: sale un grupo por competición y temporada.
export function readTable(text: string, source: SourceId, path: string): Group[] {
  const [header, ...rows] = text.trimEnd().split('\n')
  if (header !== HEADER) throw new Error(`${path}: cabecera desconocida`)
  const groups = new Map<string, Group>()

  rows.forEach((row, index) => {
    const line = index + 2
    const cells = row.split(',')
    if (cells.length !== COLUMNS) throw new Error(`${path}:${line}: fila mal formada`)
    const [competition, season, round, date, home, away, score, status, neutral] = cells
    const key = `${competition}|${season}`
    const group = groups.get(key) ?? {
      file: {
        source,
        path,
        competition: competition as CompetitionId,
        season: Number(season),
        qualifying: false,
        detailed: false,
      },
      matches: [],
    }
    groups.set(key, group)
    group.matches.push({
      file: path,
      line,
      round,
      date: date || null,
      time: null,
      utcOffset: null,
      home,
      away,
      score: parseScore(score),
      awarded: status === 'awarded',
      neutral: neutral === 'yes',
      venue: null,
      attendance: null,
      detail: null,
    })
  })
  return [...groups.values()]
}
