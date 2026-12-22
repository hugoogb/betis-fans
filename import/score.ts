import type { Pair, Score } from './types'

const PATTERN =
  /^(?:(?<pens>\d+-\d+) pen\. )?(?<goals>\d+-\d+)(?<extra> a\.e\.t\.)?(?: \((?<first>\d+-\d+)(?:, (?<second>\d+-\d+))?\))?$/

function pair(text: string | undefined): Pair | null {
  if (!text) return null
  const [home, away] = text.split('-').map(Number)
  return [home, away]
}

export function parseScore(text: string): Score {
  const groups = PATTERN.exec(text)?.groups
  const extraTime = Boolean(groups?.extra)
  // Con prórroga el paréntesis es (90 minutos, descanso); sin ella, solo el descanso.
  if (!groups || (groups.second && !extraTime)) throw new Error(`Marcador desconocido: "${text}"`)
  return {
    goals: pair(groups.goals)!,
    halfTime: pair(extraTime ? groups.second : groups.first),
    ninety: extraTime ? pair(groups.first) : null,
    pens: pair(groups.pens),
    extraTime,
  }
}
