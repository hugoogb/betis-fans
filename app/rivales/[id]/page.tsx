import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Balance } from '@/components/Balance'
import { Cobertura } from '@/components/Cobertura'
import { ListaPartidos } from '@/components/FilaPartido'
import { NotaSinFecha } from '@/components/NotaSinFecha'
import { Pagina } from '@/components/Pagina'
import { MarcoTabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { coverage } from '@/lib/queries/common'
import { rival } from '@/lib/queries/rivals'

type Props = { params: Promise<{ id: string }> }

const load = cache((id: string) => rival(db, id))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).id)
  return found ? { title: `Betis contra ${found.name}` } : {}
}

export default async function RivalPage({ params }: Props) {
  const found = await load((await params).id)
  if (!found) notFound()
  const { total, matches, biggestWin, heaviestDefeat } = found
  const rows = [
    { ...total, name: 'Total' },
    { ...found.home, name: 'En casa' },
    { ...found.away, name: 'Fuera' },
    ...found.byCompetition,
  ]

  return (
    <Pagina titulo={`Betis contra ${found.name}`} intro={<Cobertura rows={await coverage(db)} />}>
      <div className="mt-6">
        <Balance summary={total} />
      </div>
      <MarcoTabla nombre="Balance por campo y competición">
        <thead className="text-tinta-suave text-[0.92rem]">
          <tr>
            <td />
            <th scope="col">Jugados</th>
            <th scope="col">Ganados</th>
            <th scope="col">Empatados</th>
            <th scope="col">Perdidos</th>
            <th scope="col">A favor</th>
            <th scope="col">En contra</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row" className="text-left whitespace-nowrap">
                {row.name}
              </th>
              <td>{row.played}</td>
              <td>{row.won}</td>
              <td>{row.drawn}</td>
              <td>{row.lost}</td>
              <td>{row.goalsFor}</td>
              <td>{row.goalsAgainst}</td>
            </tr>
          ))}
        </tbody>
      </MarcoTabla>
      <div className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">
        {matches.some((m) => m.neutral) && (
          <p>Los partidos en campo neutral solo cuentan en el total.</p>
        )}
        {matches.some((m) => m.homePens !== null) && (
          <p>Los penaltis no cambian el resultado: cuenta el marcador del partido.</p>
        )}
      </div>

      {biggestWin && (
        <section className="mt-12">
          <h2>Mayor victoria</h2>
          <ListaPartidos rows={[biggestWin]} />
        </section>
      )}
      {heaviestDefeat && (
        <section className="mt-12">
          <h2>Mayor derrota</h2>
          <ListaPartidos rows={[heaviestDefeat]} />
        </section>
      )}
      <section className="mt-12">
        <h2>Todos los partidos</h2>
        <NotaSinFecha rows={matches}>
          No sabemos la fecha de algunos partidos. Van al final de su temporada, sin orden de juego.
        </NotaSinFecha>
        <ListaPartidos rows={matches} />
        <Link
          href={`/partidos?rival=${found.id}`}
          className="enlace mt-4 inline-flex min-h-11 items-center"
        >
          Filtrar estos partidos
        </Link>
      </section>
    </Pagina>
  )
}
