import type { MatchRow } from '@/lib/queries/common'
import { RESULTADO } from '@/lib/texto'

const ESTILO = {
  win: 'bg-verde text-white',
  draw: 'bg-[#dfe9e2]',
  loss: 'inset-ring-2 inset-ring-tinta-suave',
}

export function Marcador({ row }: { row: MatchRow }) {
  return (
    <span
      className={`font-display cifras inline-block min-w-16 rounded-[3px] px-2 pt-1.5 pb-1 text-center text-2xl leading-none font-black ${row.result ? ESTILO[row.result] : ''}`}
    >
      {row.homeGoals}-{row.awayGoals}
      {row.result && <span className="sr-only"> {RESULTADO[row.result]}</span>}
    </span>
  )
}
