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

const FASES: Record<string, string> = {
  qualifying: 'Previa',
  group: 'Fase de grupos',
  playoff: 'Eliminatoria previa a octavos',
  r1: 'Primera ronda',
  r2: 'Segunda ronda',
  r3: 'Dieciseisavos',
  r16: 'Octavos',
  qf: 'Cuartos',
  sf: 'Semifinal',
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

export function nombreFase(phase: string, matchday: number | null): string {
  if (phase === 'league') return `Jornada ${matchday}`
  const name = FASES[phase]
  if (!name) throw new Error(`Fase desconocida: ${phase}`)
  return name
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
