import { resolveDate, seasonRange, type SeasonRange } from './dates'
import { readTeams } from './read-results'
import type { RawEvent, RawMatch, RawPlayer, Score, Side } from './types'

const HEADER = /^\w{3} \w{3} \d{1,2}(?: \d{4})? \d{2}:\d{2} UTC/
const HEADER_PARTS =
  /^(\w{3}) (\w{3}) (\d{1,2})(?: \d{4})? (\d{2}:\d{2}) UTC([+-]\d+) @ (.+), Att: (\d+)$/
const CARD_LINE = /^ {4}(\S+): +(.+)$/
const EVENT = /^(?:(.+) )?(\d+)(?:\+(\d+))?'(?:\((og|p)\))?$/
const PLAYER = /\s*([^,()[\]]+?)( \[c\])?(?=\s*(?:[(),]| - |$))/y
const SUBSTITUTION = /\s*\((\d+)(?:\+\d+)?' /y

const CARDS: Record<string, RawEvent['kind']> = {
  Yellow: 'yellow',
  'Yellow-Red': 'second_yellow',
  Red: 'red',
}

type Block = { line: number; round: string; lines: string[] }

function splitBlocks(text: string): Block[] {
  const blocks: Block[] = []
  let round = ''
  text.split('\n').forEach((content, index) => {
    if (content.startsWith('▪')) round = content.slice(1).trim()
    // El número de línea es el del partido, que va justo debajo de la fecha.
    else if (HEADER.test(content)) blocks.push({ line: index + 2, round, lines: [content] })
    else if (content.trim()) blocks.at(-1)?.lines.push(content)
  })
  return blocks
}

// Las listas largas siguen en la línea de abajo, con seis espacios o más.
function joinWrapped(lines: string[]): string[] {
  const joined: string[] = []
  for (const line of lines) {
    if (/^ {6}/.test(line)) joined.push(`${joined.pop()} ${line.trim()}`)
    else joined.push(line.trimEnd())
  }
  return joined
}

function readEvents(text: string, side: Side, card?: RawEvent['kind']): RawEvent[] {
  let name = ''
  return text.split(', ').map((item) => {
    const found = EVENT.exec(item.trim())
    name = found?.[1] ?? name
    if (!found || !name) throw new Error(`Suceso desconocido: "${item}"`)
    const [, , minute, added, mark] = found
    const goal = mark === 'og' ? 'own_goal' : mark === 'p' ? 'penalty' : 'goal'
    return {
      side,
      kind: card ?? goal,
      minute: Number(minute),
      added: added ? Number(added) : null,
      name,
    }
  })
}

function readGoals(text: string, score: Score): RawEvent[] {
  const [home, away] = score.goals
  const lists = text.trim().slice(1, -1).split(';')
  if (lists.length === 2) return [...readEvents(lists[0], 'home'), ...readEvents(lists[1], 'away')]
  if (lists.length > 2 || (home > 0 && away > 0)) {
    throw new Error(`No se sabe de quién es cada gol: "${text.trim()}"`)
  }
  return readEvents(lists[0], home > 0 ? 'home' : 'away')
}

function readLineup(text: string): RawPlayer[] {
  const players: RawPlayer[] = []
  let position = 0

  const take = (pattern: RegExp) => {
    pattern.lastIndex = position
    const found = pattern.exec(text)
    if (found) position = pattern.lastIndex
    return found
  }

  const readPlayer = (line: number | null, onMinute: number | null) => {
    const found = take(PLAYER)
    if (!found) throw new Error(`Alineación desconocida: "${text.slice(position)}"`)
    const player: RawPlayer = {
      name: found[1],
      starter: onMinute === null,
      line,
      captain: Boolean(found[2]),
      onMinute,
      offMinute: null,
    }
    players.push(player)
    const substitution = take(SUBSTITUTION)
    if (!substitution) return
    player.offMinute = Number(substitution[1])
    readPlayer(null, player.offMinute)
    if (text[position] !== ')') throw new Error(`Falta un paréntesis: "${text}"`)
    position += 1
  }

  let line = 1
  readPlayer(line, null)
  while (position < text.length) {
    if (take(/, /y)) readPlayer(line, null)
    else if (take(/ - /y)) readPlayer(++line, null)
    else throw new Error(`Alineación desconocida: "${text.slice(position)}"`)
  }
  return players
}

function readBlock(block: Block, range: SeasonRange, file: string): RawMatch {
  const [header, teamsLine, ...rest] = joinWrapped(block.lines)
  const parts = HEADER_PARTS.exec(header)
  if (!parts) throw new Error(`Cabecera desconocida: "${header}"`)
  const teams = readTeams(teamsLine.trim())
  if (!teams?.score) throw new Error(`Partido desconocido: "${teamsLine}"`)

  const lineups: Partial<Record<Side, RawPlayer[]>> = {}
  const events: RawEvent[] = []
  let officials: string[] | null = null
  let side: Side | null = null

  for (const line of rest) {
    const card = CARD_LINE.exec(line)
    if (card) {
      const kind = CARDS[card[1]]
      if (!kind || !side) throw new Error(`Tarjeta desconocida: "${line}"`)
      events.push(...readEvents(card[2], side, kind))
    } else if (line.startsWith('     (')) {
      events.push(...readGoals(line, teams.score))
    } else if (line.startsWith('Refs: ')) {
      officials = line.slice('Refs: '.length).split(', ')
    } else {
      side = (['home', 'away'] as const).find((s) => line.startsWith(`${teams[s]}: `)) ?? null
      if (!side) throw new Error(`Línea desconocida: "${line}"`)
      lineups[side] = readLineup(line.slice(teams[side].length + 2))
    }
  }
  if (!lineups.home || !lineups.away || !officials) throw new Error('Ficha incompleta')

  const [, weekday, month, day, time, offset, venue, attendance] = parts
  return {
    file,
    line: block.line,
    round: block.round,
    date: resolveDate(range, weekday, month, Number(day)),
    time,
    utcOffset: Number(offset),
    ...teams,
    venue,
    attendance: Number(attendance),
    detail: { events, home: lineups.home, away: lineups.away, officials },
  }
}

export function readDetailed(text: string, file: string): RawMatch[] {
  const range = seasonRange(text, file)
  return splitBlocks(text).map((block) => {
    try {
      return readBlock(block, range, file)
    } catch (error) {
      throw new Error(`${file}:${block.line}: ${(error as Error).message}`, { cause: error })
    }
  })
}
