import type { Coverage } from '@/lib/queries/common'
import { frase } from '@/lib/texto'

export function Cobertura({ rows }: { rows: Coverage[] }) {
  return (
    <p>En el archivo: {frase(rows.map(({ group, from, to }) => `${group} de ${from} a ${to}`))}.</p>
  )
}
