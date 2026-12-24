import type { Metadata } from 'next'
import Link from 'next/link'
import { BarrasTemporadas } from '@/components/BarrasTemporadas'
import { Pagina } from '@/components/Pagina'
import { MarcoTabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { seasons } from '@/lib/queries/seasons'

export const metadata: Metadata = { title: 'Temporadas' }

export default async function TemporadasPage() {
  const rows = await seasons(db)
  return (
    <Pagina
      titulo="Temporadas"
      intro={`El puesto del Betis en Liga de ${rows[0]?.label} a ${rows.at(-1)?.label}. Cuanto más alta la barra, mejor puesto.`}
    >
      <div className="mt-8">
        <BarrasTemporadas rows={rows} />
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
          {rows.toReversed().map((row) => (
            <tr key={row.label}>
              <th scope="row" className="text-left">
                <Link href={`/temporadas/${row.label}`} className="enlace">
                  {row.label}
                </Link>
              </th>
              <td className="text-left">
                {row.competitionId === 'segunda' ? 'Segunda' : 'Primera'}
              </td>
              <td>{row.position}.º</td>
              <td>{row.points}</td>
            </tr>
          ))}
        </tbody>
      </MarcoTabla>
    </Pagina>
  )
}
