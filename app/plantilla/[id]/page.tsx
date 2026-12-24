import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { ListaPartidos } from '@/components/FilaPartido'
import { Pagina } from '@/components/Pagina'
import { db } from '@/lib/db'
import { player, squadSeason } from '@/lib/queries/people'
import { frase, plural } from '@/lib/texto'

type Props = { params: Promise<{ id: string }> }

const load = cache((id: string) => player(db, id))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).id)
  return found ? { title: found.name } : {}
}

export default async function JugadorPage({ params }: Props) {
  const found = await load((await params).id)
  if (!found) notFound()
  const facts = [
    plural(found.played, 'partido', 'partidos'),
    `${found.starts} de titular`,
    plural(found.goals, 'gol', 'goles'),
    plural(found.yellows, 'amarilla', 'amarillas'),
    plural(found.reds, 'roja', 'rojas'),
  ]
  return (
    <Pagina titulo={found.name} intro={`Liga ${await squadSeason(db)}: ${frase(facts)}.`}>
      <section className="mt-12">
        <h2>Partidos que jugó</h2>
        <ListaPartidos rows={found.matches} />
      </section>
      <Link href="/plantilla" className="enlace mt-6 inline-flex min-h-11 items-center">
        Toda la plantilla
      </Link>
    </Pagina>
  )
}
