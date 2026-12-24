import { isLeague, phaseOf, type FinalMatch } from './normalise'
import type { RawMatch, SourceFile } from './types'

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

// Todos contra todos a ida y vuelta, sin contar segundas fases ni promociones.
function leagueProblem(file: SourceFile, matches: RawMatch[]): string | null {
  if (!isLeague(file)) return null
  const league = matches.filter((m) => phaseOf(m.round, file) === 'league')
  const teams = new Set(league.flatMap((m) => [m.home, m.away])).size
  const expected = teams * (teams - 1)
  if (league.length === expected) return null
  return `${file.path}: ${league.length} partidos, se esperaban ${expected} en ${file.season}`
}

export function validate(
  read: { file: SourceFile; matches: RawMatch[] }[],
  final: FinalMatch[],
): void {
  const problems: string[] = []

  for (const { file, matches } of read) {
    if (matches.length === 0) problems.push(`${file.path}: no se ha leído ningún partido`)
    const league = leagueProblem(file, matches)
    if (league) problems.push(league)
    // Se mira lo leído, no lo corregido: una corrección cambia el marcador y no los sucesos.
    for (const match of matches) {
      for (const problem of detailProblems(match)) {
        problems.push(`${match.file}:${match.line}: ${problem}`)
      }
    }
  }

  for (const { slug, season, date } of final) {
    if (date && (date < `${season}-07-01` || date > `${season + 1}-07-31`)) {
      problems.push(`${slug}: la fecha ${date} no es de la temporada`)
    }
  }

  if (problems.length) throw new Error(`El archivo no es válido:\n${problems.join('\n')}`)
}
