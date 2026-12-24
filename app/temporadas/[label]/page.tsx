import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Balance } from '@/components/Balance'
import { ListaPartidos } from '@/components/FilaPartido'
import { Pagina } from '@/components/Pagina'
import { Tabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { season } from '@/lib/queries/seasons'

type Props = { params: Promise<{ label: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Temporada ${(await params).label}` }
}

export default async function TemporadaPage({ params }: Props) {
  const detail = await season(db, (await params).label)
  if (!detail) notFound()
  const { row, summary, table, matches, missing } = detail
  const competitions = [...Map.groupBy(matches, (m) => m.competition)]

  return (
    <Pagina titulo={`Temporada ${row.label}`}>
      <p className="font-display text-verde-hondo mt-5 text-3xl font-black">
        {row.position}.º en {row.competitionId === 'segunda' ? 'Segunda' : 'Primera'}, {row.points}{' '}
        puntos
      </p>
      <div className="mt-3 max-w-[62ch]">
        <Balance summary={summary} />
        {missing.length > 0 && (
          <p className="mt-2">
            En el archivo no hay partidos de {missing.join(' ni de ')} de esta temporada.
          </p>
        )}
        {row.label === '2021-22' && (
          <p className="mt-2">
            El Betis ganó la Copa.{' '}
            <Link href="/copa-2022" className="enlace">
              Ver el camino de 2022
            </Link>
          </p>
        )}
      </div>

      <section className="mt-12">
        <h2>Clasificación</h2>
        <Tabla rows={table} />
        <p className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">
          Clasificación calculada con los resultados. Puede variar de la oficial si hubo sanciones.
        </p>
      </section>

      {competitions.map(([name, rows]) => (
        <section key={name} className="mt-14">
          <h2>{name}</h2>
          <ListaPartidos rows={rows} />
        </section>
      ))}
    </Pagina>
  )
}
