import Link from 'next/link'
import type { SeasonRow } from '@/lib/queries/seasons'

const TEAMS = 20

export function BarrasTemporadas({ rows }: { rows: SeasonRow[] }) {
  return (
    <ol className="relative flex h-80 items-stretch gap-1 overflow-x-auto pt-1 pb-3 md:h-96 md:gap-2">
      {rows.map(({ label, competitionId, position, points }) => {
        const second = competitionId === 'segunda'
        const height = second ? 1 : TEAMS + 1 - position
        return (
          <li key={label} className="min-w-12 flex-1">
            <Link
              href={`/temporadas/${label}`}
              className="group flex h-full flex-col text-center outline-offset-[-3px]"
            >
              <span className="flex min-h-0 flex-1 flex-col justify-end">
                <span className="font-display cifras text-xl font-black">
                  {second && (
                    <span className="font-texto block text-xs leading-none tracking-tight">
                      Segunda
                    </span>
                  )}
                  {position}.º
                  <span className="sr-only">
                    {' '}
                    en {second ? 'Segunda' : 'Primera'}, {points} puntos, temporada{' '}
                  </span>
                </span>
                <span
                  className={
                    second
                      ? 'border-verde rounded-t-[3px] border-2 border-b-0'
                      : 'bg-verde group-hover:bg-verde-hondo rounded-t-[3px]'
                  }
                  style={{ height: `${(height / TEAMS) * 82}%` }}
                />
              </span>
              <span className="border-tinta-suave cifras border-t pt-1.5 text-[0.82rem] whitespace-nowrap">
                {label}
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
