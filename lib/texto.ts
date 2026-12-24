import type { Phase } from '@/import/phases'

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const FASES: Record<Exclude<Phase, 'league'>, string> = {
  'second-phase': 'Segunda fase',
  promotion: 'Fase de ascenso',
  qualifying: 'Previa',
  group: 'Fase de grupos',
  playoff: 'Eliminatoria previa a octavos',
  r1: 'Primera ronda',
  'r1-replay': 'Desempate de primera ronda',
  r2: 'Segunda ronda',
  'r2-replay': 'Desempate de segunda ronda',
  r3: 'Tercera ronda',
  r4: 'Cuarta ronda',
  r5: 'Quinta ronda',
  r32: 'Dieciseisavos',
  'r32-replay': 'Desempate de dieciseisavos',
  r16: 'Octavos',
  'r16-replay': 'Desempate de octavos',
  qf: 'Cuartos',
  'qf-replay': 'Desempate de cuartos',
  sf: 'Semifinal',
  'sf-replay': 'Desempate de semifinal',
  final: 'Final',
}

export const RESULTADO = { win: 'Victoria', draw: 'Empate', loss: 'Derrota' } as const

// Sin objetos Date: en otra zona horaria, un día suelto puede pasar al anterior.
const partes = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return { year, month: MESES[month - 1], day }
}

export function fechaLarga(date: string): string {
  const { year, month, day } = partes(date)
  return `${day} de ${month} de ${year}`
}

export function fechaCorta(date: string): string {
  const { year, month, day } = partes(date)
  return `${day} ${month.slice(0, 3)} ${year}`
}

export function diaYMes(date: string): string {
  const { month, day } = partes(date)
  return `${day} de ${month}`
}

type Ronda = { competitionId: string; seasonId: number; phase: string; matchday: number | null }

// Sin jornada conocida, una liga no tiene más que decir que su nombre.
export function nombreFase({ competitionId, seasonId, phase, matchday }: Ronda): string | null {
  if (phase === 'league') return matchday === null ? null : `Jornada ${matchday}`
  if (competitionId === 'copa') {
    // Desde 2020-21 la tercera ronda de la Copa es la de dieciseisavos.
    if (phase === 'r3' && seasonId >= 2020) return FASES.r32
    // En 1925-26, dos equipos empatados en su grupo jugaron otro partido.
    if (phase === 'playoff') return 'Desempate de grupo'
  }
  const name = FASES[phase as keyof typeof FASES]
  if (!name) throw new Error(`Fase desconocida: ${phase}`)
  return name
}

export function competicionYFase(row: Ronda & { competition: string }): string {
  const phase = nombreFase(row)
  return phase ? `${row.competition}, ${phase.toLowerCase()}` : row.competition
}

export function nombreLegible(printed: string): string {
  return printed
    .split(' ')
    .map((word, i) => {
      if (word !== word.toUpperCase()) return word
      if (i > 0 && ['DE', 'DEL', 'LA'].includes(word)) return word.toLowerCase()
      return word.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (all) => all.toUpperCase())
    })
    .join(' ')
}

export const minuto = (minute: number, added: number | null) =>
  added === null ? `${minute}'` : `${minute}+${added}'`

export const frase = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}`

export const plural = (count: number, one: string, many: string) =>
  `${numero(count)} ${count === 1 ? one : many}`

// Miles con punto, como en España: 65.222. Con cuatro cifras, también.
export const numero = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, '.')
