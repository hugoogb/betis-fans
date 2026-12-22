import type { FinalMatch } from './normalise'
import type { CompetitionId, RawMatch, SourceFile } from './types'

// Todos contra todos a ida y vuelta: 20 equipos en Primera, 22 en Segunda.
const LEAGUE_MATCHES: Partial<Record<CompetitionId, number>> = { liga: 380, segunda: 462 }
const GOALS = ['goal', 'penalty', 'own_goal']

function detailProblems({ score, detail }: RawMatch): string[] {
  if (!detail) return []
  const problems: string[] = []
  for (const [index, side] of (['home', 'away'] as const).entries()) {
    const starters = detail[side].filter((p) => p.starter).length
    if (starters !== 11) problems.push(`${starters} titulares en vez de 11`)
    const goals = detail.events.filter((e) => e.side === side && GOALS.includes(e.kind)).length
    const expected = score?.goals[index] ?? 0
    if (goals !== expected) problems.push(`${goals} goles anotados y ${expected} en el marcador`)
  }
  return problems
}

export function validate(
  read: { file: SourceFile; matches: RawMatch[] }[],
  final: FinalMatch[],
): void {
  const problems: string[] = []

  for (const { file, matches } of read) {
    const expected = LEAGUE_MATCHES[file.competition]
    if (matches.length === 0) problems.push(`${file.path}: no se ha leído ningún partido`)
    else if (expected && matches.length !== expected) {
      problems.push(`${file.path}: ${matches.length} partidos, se esperaban ${expected}`)
    }
    // Se mira lo leído, no lo corregido: una corrección cambia el marcador y no los sucesos.
    for (const match of matches) {
      for (const problem of detailProblems(match)) {
        problems.push(`${match.file}:${match.line}: ${problem}`)
      }
    }
  }

  for (const { slug, season, date } of final) {
    if (date < `${season}-07-01` || date > `${season + 1}-07-31`) {
      problems.push(`${slug}: la fecha ${date} no es de la temporada`)
    }
  }

  if (problems.length) throw new Error(`El archivo no es válido:\n${problems.join('\n')}`)
}
