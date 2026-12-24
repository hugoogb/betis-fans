import type { Metadata } from 'next'
import Link from 'next/link'
import { ListaPartidos } from '@/components/FilaPartido'
import { Pagina } from '@/components/Pagina'
import { db } from '@/lib/db'
import type { MatchRow } from '@/lib/queries/common'
import { listMatches } from '@/lib/queries/matches'
import { nombreFase } from '@/lib/texto'

export const metadata: Metadata = { title: 'El camino de 2022' }

function global(rows: MatchRow[]) {
  const goals = (own: boolean) =>
    rows.reduce((sum, m) => sum + ((m.atHome === own ? m.homeGoals : m.awayGoals) ?? 0), 0)
  const rival = rows[0].atHome ? rows[0].away : rows[0].home
  return `Betis ${goals(true)}-${goals(false)} ${rival.name} en el total`
}

export default async function CopaPage() {
  const { rows } = await listMatches(db, { temporada: '2021-22', competicion: 'copa' }, 1)
  const rounds = [...Map.groupBy(rows.toReversed(), (m) => m.phase)]
  return (
    <Pagina
      titulo="El camino de 2022"
      intro="Ocho partidos, seis victorias y dos empates. El Betis empezó en Alicante el 1 de diciembre de 2021 y levantó la Copa en La Cartuja el 23 de abril de 2022."
    >
      {rounds.map(([phase, matches]) => (
        <section key={phase} className="mt-10">
          <h2>{nombreFase(phase, null)}</h2>
          {matches.length > 1 && <p className="mt-2 font-semibold">{global(matches)}</p>}
          <ListaPartidos rows={matches} />
        </section>
      ))}
      <Link
        href="/vitrina/2022"
        className="bg-verde-hondo mt-12 inline-flex min-h-12 items-center rounded-[4px] px-5 font-semibold text-white"
      >
        Ver la Copa en la vitrina
      </Link>
    </Pagina>
  )
}
