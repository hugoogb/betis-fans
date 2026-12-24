import type { Metadata } from 'next'
import Link from 'next/link'
import { BarrasTemporadas } from '@/components/BarrasTemporadas'
import { Pagina } from '@/components/Pagina'
import { MarcoTabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { category, seasons, withLeague } from '@/lib/queries/seasons'

export const metadata: Metadata = { title: 'Temporadas' }

export default async function TemporadasPage() {
  const rows = await seasons(db)
  const leagues = withLeague(rows)
  return (
    <Pagina
      titulo="Temporadas"
      intro={`El puesto del Betis en Liga de ${leagues[0]?.label} a ${leagues.at(-1)?.label}. Cuanto más alta la barra, mejor puesto. Desliza para ver las antiguas.`}
    >
      <div className="mt-8">
        <BarrasTemporadas rows={leagues} />
      </div>
      <h2 className="mt-14">Todas las temporadas</h2>
      <MarcoTabla nombre="Todas las temporadas">
        <thead className="text-tinta-suave text-[0.92rem]">
          <tr>
            <th scope="col" className="text-left">
              Temporada
            </th>
            <th scope="col" className="text-left">
              Categoría
            </th>
            <th scope="col">Puesto</th>
            <th scope="col">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {rows.toReversed().map(({ league, ...row }) => (
            <tr key={row.label}>
              <th scope="row" className="text-left">
                <Link href={`/temporadas/${row.label}`} className="enlace">
                  {row.label}
                </Link>
              </th>
              {league ? (
                <>
                  <td className="text-left first-letter:uppercase">
                    {category({ ...row, league })}
                  </td>
                  <td>{league.position}.º</td>
                  <td>{league.points}</td>
                </>
              ) : (
                <td colSpan={3} className="text-left">
                  Solo hay partidos de Copa
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </MarcoTabla>
      <p className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">
        Hasta 1994-95 una victoria valía dos puntos. Desde entonces vale tres.
      </p>
    </Pagina>
  )
}
