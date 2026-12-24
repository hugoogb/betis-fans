import type { Coverage } from '@/lib/queries/common'
import { frase } from '@/lib/texto'

export function Cobertura({ rows }: { rows: Coverage[] }) {
  const spans = rows.map(({ group, from, to }) =>
    from === to ? `${group} de ${from}` : `${group} de ${from} a ${to}`,
  )
  return (
    <p>En el archivo: {frase(spans)}. Faltan los siete años en Tercera, de 1947-48 a 1953-54.</p>
  )
}
