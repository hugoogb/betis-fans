import Link from 'next/link'
import type { MatchRow } from '@/lib/queries/common'
import { fechaCorta, nombreFase } from '@/lib/texto'
import { Marcador } from './Marcador'

const peso = (id: string) => (id === 'betis' ? 'font-bold' : '')

// La versión compacta pone la fecha encima de los equipos también en pantallas anchas.
export function FilaPartido({ row, compacta }: { row: MatchRow; compacta?: boolean }) {
  return (
    <li className="border-linea border-b">
      <Link
        href={`/partidos/${row.slug}`}
        className={`hover:bg-superficie grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-1 py-3 ${compacta ? '' : 'md:grid-cols-[7rem_15rem_1fr_auto_1fr] md:gap-x-5'}`}
      >
        <span
          className={`text-tinta-suave col-span-3 flex flex-wrap gap-x-3 text-[0.92rem] ${compacta ? '' : 'md:contents'}`}
        >
          <span className="cifras">{row.date ? fechaCorta(row.date) : 'Sin fecha'}</span>{' '}
          <span>
            {row.competition}, {nombreFase(row.phase, row.matchday).toLowerCase()}
          </span>
        </span>{' '}
        <span className={`min-w-0 text-right wrap-break-word ${peso(row.home.id)}`}>
          {row.home.name}
        </span>{' '}
        <Marcador row={row} />{' '}
        <span className={`min-w-0 wrap-break-word ${peso(row.away.id)}`}>
          {row.away.name}
          {row.homePens !== null && (
            <span className="text-tinta-suave block text-[0.92rem] font-normal">
              {row.homePens}-{row.awayPens} en penaltis
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

export function ListaPartidos({ rows, compacta }: { rows: MatchRow[]; compacta?: boolean }) {
  return (
    <ol className="border-linea mt-5 border-t">
      {rows.map((row) => (
        <FilaPartido key={row.slug} row={row} compacta={compacta} />
      ))}
    </ol>
  )
}
