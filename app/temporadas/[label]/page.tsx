import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Balance } from '@/components/Balance'
import { ListaPartidos } from '@/components/FilaPartido'
import { NotaSinFecha } from '@/components/NotaSinFecha'
import { Pagina } from '@/components/Pagina'
import { Tabla } from '@/components/Tabla'
import trophies from '@/data/trophies.json'
import { db } from '@/lib/db'
import {
  category,
  lastSeasonWithTwoPoints,
  season,
  withLeague,
  type SeasonDetail,
} from '@/lib/queries/seasons'

// Desde aquí el orden también se calcula, sin clasificación publicada.
const FIRST_COMPUTED = 2012

type Props = { params: Promise<{ label: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Temporada ${(await params).label}` }
}

// De dónde sale la tabla y qué hay que saber para leerla.
function notas({ row, matches }: SeasonDetail) {
  const notes = [
    row.id < FIRST_COMPUTED
      ? 'Los puntos se calculan con los resultados, menos las sanciones. El orden es el publicado en Wikipedia.'
      : 'Clasificación calculada con los resultados. Puede variar de la oficial si hubo sanciones.',
  ]
  if (row.id <= lastSeasonWithTwoPoints) notes.push('Una victoria valía dos puntos.')
  if (matches.some((m) => m.phase === 'promotion')) {
    notes.push('La fase de ascenso no cuenta en esta tabla.')
  }
  return notes.join(' ')
}

export default async function TemporadaPage({ params }: Props) {
  const detail = await season(db, (await params).label)
  if (!detail) notFound()
  const { row, summary, table, matches, missing } = detail
  const [league] = withLeague([row])
  const competitions = [...Map.groupBy(matches, (m) => m.competition)]
  const trophy = trophies.find((found) => found.season === row.label)

  return (
    <Pagina titulo={`Temporada ${row.label}`}>
      {league && (
        <p className="font-display text-verde-hondo mt-5 text-3xl font-black">
          {league.league.position}.º en {category(league)}, {league.league.points} puntos
        </p>
      )}
      <div className="mt-3 max-w-[62ch]">
        <Balance summary={summary} />
        {missing.length > 0 && (
          <p className="mt-2">
            En el archivo no hay partidos de {missing.join(' ni de ')} de esta temporada.
          </p>
        )}
        {trophy && (
          <p className="mt-2">
            El Betis ganó la {trophy.title.startsWith('Liga') ? 'Liga' : 'Copa'}.{' '}
            {trophy.year === 2022 ? (
              <Link href="/copa-2022" className="enlace">
                Ver el camino de 2022
              </Link>
            ) : (
              <Link href={`/vitrina/${trophy.year}`} className="enlace">
                Ver el trofeo
              </Link>
            )}
          </p>
        )}
      </div>

      {league && (
        <section className="mt-12">
          <h2>Clasificación</h2>
          <Tabla rows={table} />
          <p className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">
            {notas(detail)}{' '}
            <Link href="/fuentes" className="enlace">
              Fuentes y licencias
            </Link>
          </p>
        </section>
      )}

      {competitions.map(([name, rows]) => (
        <section key={name} className="mt-14">
          <h2>{name}</h2>
          <NotaSinFecha rows={rows}>
            {rows[0].phase === 'league'
              ? 'No sabemos la fecha de estos partidos. Van ordenados por rival, no por orden de juego.'
              : 'De algunos partidos no sabemos la fecha. Van con los de su ronda, al final.'}
          </NotaSinFecha>
          <ListaPartidos rows={rows} />
        </section>
      ))}
    </Pagina>
  )
}
