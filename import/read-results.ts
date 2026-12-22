import { resolveDate, seasonRange } from './dates'
import { parseScore } from './score'
import type { RawMatch } from './types'

const DATE = /^\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\w{3}) (\d{1,2})(?: \d{4})?\s*$/
const TIME = /^\s*(?:(\d{2}:\d{2})\s+)?(.*?)\s*$/
const SCORE = String.raw`(?:\d+-\d+ pen\. )?\d+-\d+(?: a\.e\.t\.)?(?: \([^)]*\))?`
const SCORE_LAST = new RegExp(String.raw`^(.+?)\s+v (.+?)\s+(${SCORE})$`)
const SCORE_BETWEEN = new RegExp(String.raw`^(.+?)\s{2,}(${SCORE})\s{2,}(.+)$`)
const NOT_PLAYED = /^(\D.*?)\s+(?:v|-)\s+(.+)$/
const TAG = /\s+\[(awarded|cancelled)\]$/
const ANY_SCORE = /\d+-\d+/

type Teams = Pick<RawMatch, 'home' | 'away' | 'score' | 'awarded'>

export function readTeams(content: string): Teams | null {
  const awarded = TAG.exec(content)?.[1] === 'awarded'
  const text = content.replace(TAG, '')
  if (text.includes('[')) return null

  const last = SCORE_LAST.exec(text)
  if (last) return { home: last[1], away: last[2], score: parseScore(last[3]), awarded }

  const between = SCORE_BETWEEN.exec(text)
  if (between) {
    return { home: between[1], away: between[3], score: parseScore(between[2]), awarded }
  }
  const pending = ANY_SCORE.test(text) ? null : NOT_PLAYED.exec(text)
  return pending && { home: pending[1], away: pending[2], score: null, awarded }
}

export function readResults(text: string, file: string): RawMatch[] {
  const range = seasonRange(text, file)
  const matches: RawMatch[] = []
  let round = ''
  let date = ''

  text.split('\n').forEach((content, index) => {
    if (!content.trim() || /^[#=]/.test(content)) return
    if (content.startsWith('▪')) {
      round = content.slice(1).trim()
      return
    }
    const line = index + 1
    try {
      const day = DATE.exec(content)
      if (day) {
        date = resolveDate(range, day[1], day[2], Number(day[3]))
        return
      }
      const [, time = null, rest] = TIME.exec(content)!
      const teams = readTeams(rest)
      if (!teams || !date) throw new Error(`Línea desconocida: "${content.trim()}"`)
      matches.push({
        file,
        line,
        round,
        date,
        time,
        utcOffset: null,
        ...teams,
        venue: null,
        attendance: null,
        detail: null,
      })
    } catch (error) {
      throw new Error(`${file}:${line}: ${(error as Error).message}`, { cause: error })
    }
  })
  return matches
}
