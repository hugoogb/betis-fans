import Link from 'next/link'
import type { MatchRow } from '@/lib/queries/common'
import { fechaLarga, nombreFase } from '@/lib/texto'

// Un partido como entrada de papel, con las muescas del corte.
export function Entrada({ titulo, row }: { titulo: string; row: MatchRow }) {
  return (
    <Link
      href={`/partidos/${row.slug}`}
      className="group grid max-w-[33rem] grid-cols-[1fr_7rem] drop-shadow-[0_14px_18px_rgb(3_40_20/0.35)] md:grid-cols-[1fr_9rem]"
    >
      <span className="entrada-cuerpo bg-superficie block p-5 md:p-6">
        <span className="block text-[0.95rem]">{titulo}</span>{' '}
        <span className="font-display my-1.5 block text-[clamp(1.6rem,4vw,2.2rem)] leading-tight font-black group-hover:underline">
          {row.home.name} - {row.away.name}
        </span>{' '}
        <span className="block text-[0.95rem]">
          {row.competition}, {nombreFase(row.phase, row.matchday).toLowerCase()}
          <br />
          {row.date && fechaLarga(row.date)}
        </span>
      </span>{' '}
      <span className="entrada-talon bg-verde grid place-content-center border-l-2 border-dashed border-white p-3 text-white">
        <span className="font-display cifras text-[2.6rem] leading-none font-black md:text-[3.2rem]">
          {row.homeGoals}-{row.awayGoals}
        </span>
      </span>
    </Link>
  )
}
