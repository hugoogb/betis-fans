import type { Summary } from '@/lib/queries/common'
import { plural } from '@/lib/texto'

export function Balance({ summary: s }: { summary: Summary }) {
  return (
    <p className="cifras">
      <strong>{plural(s.played, 'partido', 'partidos')}</strong>
      {`: ${plural(s.won, 'ganado', 'ganados')}, ${plural(s.drawn, 'empatado', 'empatados')}, ${plural(s.lost, 'perdido', 'perdidos')}. `}
      {`${plural(s.goalsFor, 'gol', 'goles')} a favor y ${s.goalsAgainst} en contra.`}
    </p>
  )
}
