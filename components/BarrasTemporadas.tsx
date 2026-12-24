import Link from 'next/link'
import { Fragment } from 'react'
import { category, type LeagueSeason } from '@/lib/queries/seasons'

const TEAMS = 20

function Barra({ row }: { row: LeagueSeason }) {
  const { competitionId, position, points } = row.league
  const second = competitionId === 'segunda'
  const height = second ? 1 : TEAMS + 1 - position
  return (
    <li className="min-w-12 flex-1">
      <Link
        href={`/temporadas/${row.label}`}
        className="group flex h-full flex-col text-center outline-offset-[-3px]"
      >
        <span className="flex min-h-0 flex-1 flex-col justify-end">
          <span className="font-display cifras text-xl font-black">
            {second && (
              <span className="font-texto block text-xs leading-none tracking-tight">Segunda</span>
            )}
            {position}.º
            <span className="sr-only">
              {' '}
              en {category(row)}, {points} puntos, temporada{' '}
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
          {row.label}
        </span>
      </Link>
    </li>
  )
}

// Los años sin Liga en el archivo dejan un hueco, para que no parezcan seguidos.
function Hueco({ from, to }: { from: number; to: number }) {
  return (
    <li className="text-tinta-suave flex min-w-20 flex-col text-center text-[0.82rem]">
      <span className="flex flex-1 flex-col justify-end pb-1.5">Sin Liga en el archivo</span>
      <span className="border-tinta-suave cifras border-t border-dashed pt-1.5 whitespace-nowrap">
        {from} a {to}
      </span>
    </li>
  )
}

// La más reciente va primero y a la derecha: así se ve sin desplazar la gráfica.
export function BarrasTemporadas({ rows }: { rows: LeagueSeason[] }) {
  const newest = rows.toReversed()
  return (
    <ol className="relative flex h-80 flex-row-reverse items-stretch gap-1 overflow-x-auto pt-1 pb-3 md:h-96 md:gap-2">
      {newest.map((row, i) => {
        const older = newest[i + 1]
        return (
          <Fragment key={row.id}>
            <Barra row={row} />
            {older && row.id - older.id > 1 && <Hueco from={older.id + 1} to={row.id} />}
          </Fragment>
        )
      })}
    </ol>
  )
}
