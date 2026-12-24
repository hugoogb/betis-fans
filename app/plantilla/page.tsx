import type { Metadata } from 'next'
import Link from 'next/link'
import { Pagina } from '@/components/Pagina'
import { MarcoTabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { squad, squadSeason } from '@/lib/queries/people'

export const metadata: Metadata = { title: 'Plantilla' }

export default async function PlantillaPage() {
  const [label, rows] = await Promise.all([squadSeason(db), squad(db)])
  return (
    <Pagina
      titulo={`Plantilla ${label ?? ''}`}
      intro={`Los ${rows.length} jugadores que jugaron con el Betis en Liga. El archivo aún no tiene datos de la temporada actual.`}
    >
      <MarcoTabla nombre="Jugadores">
        <thead className="text-tinta-suave text-[0.92rem]">
          <tr>
            <th scope="col" className="text-left">
              Jugador
            </th>
            <th scope="col">Partidos</th>
            <th scope="col">Titular</th>
            <th scope="col">Goles</th>
            <th scope="col">Amarillas</th>
            <th scope="col">Rojas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="text-left">
                <Link href={`/plantilla/${row.id}`} className="enlace">
                  {row.name}
                </Link>
              </th>
              <td>{row.played}</td>
              <td>{row.starts}</td>
              <td className={row.goals ? 'font-bold' : ''}>{row.goals}</td>
              <td>{row.yellows}</td>
              <td>{row.reds}</td>
            </tr>
          ))}
        </tbody>
      </MarcoTabla>
      <p className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">
        Una segunda amarilla suma una amarilla y una roja.
      </p>
    </Pagina>
  )
}
