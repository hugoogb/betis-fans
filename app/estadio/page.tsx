import type { Metadata } from 'next'
import Link from 'next/link'
import { Balance } from '@/components/Balance'
import { Fuentes } from '@/components/Fuentes'
import { Pagina } from '@/components/Pagina'
import estadio from '@/data/estadio.json'
import { db } from '@/lib/db'
import { homeAt } from '@/lib/queries/venues'
import { fechaCorta, fechaLarga, numero } from '@/lib/texto'

export const metadata: Metadata = { title: 'Estadio' }

export default async function EstadioPage() {
  const { summary, crowds } = await homeAt(db, 'la-cartuja')
  const most = Math.max(...crowds.map((row) => row.attendance))
  const average = Math.round(crowds.reduce((sum, r) => sum + r.attendance, 0) / crowds.length)

  return (
    <Pagina
      titulo="Estadio"
      intro="El Betis juega en La Cartuja mientras duran las obras del Benito Villamarín."
    >
      <section className="bg-verde-hondo sobre-verde mt-10 p-6 text-white md:p-10">
        <h2>¿Cuándo vuelve al Villamarín?</h2>
        <p className="mt-3 max-w-[62ch]">{estadio.regreso.text}</p>
        <p className="mt-3 text-[0.92rem]">
          A {fechaLarga(estadio.regreso.asOf)}.{' '}
          <a href={estadio.sources[estadio.regreso.source][1]} className="underline">
            Fuente: Flashscore
          </a>
        </p>
      </section>

      {crowds.length > 0 && (
        <section className="mt-14">
          <h2>La Liga 2025-26 en La Cartuja</h2>
          <div className="mt-3">
            <Balance summary={summary} />
            <p>Media de {numero(average)} espectadores por partido.</p>
          </div>
          <ol className="mt-6">
            {crowds.map((row) => (
              <li key={row.slug}>
                <Link
                  href={`/partidos/${row.slug}`}
                  className="group grid min-h-11 grid-cols-[6.5rem_1fr] items-center gap-x-4 md:grid-cols-[7rem_10rem_1fr]"
                >
                  <span className="text-tinta-suave cifras text-[0.92rem]">
                    {row.date && fechaCorta(row.date)}
                  </span>{' '}
                  <span className="group-hover:underline">{row.away.name}</span>{' '}
                  <span className="flex items-center gap-3 max-md:col-span-2 max-md:pb-2">
                    <span
                      className="bg-verde h-5 rounded-r-[3px]"
                      style={{ width: `${(row.attendance / most) * 80}%` }}
                    />
                    <span className="cifras font-semibold">{numero(row.attendance)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-16">
        <h2>El Benito Villamarín</h2>
        <ol className="mt-5">
          {estadio.villamarin.map(({ year, text }) => (
            <li key={year} className="border-linea grid grid-cols-[5rem_1fr] gap-x-4 border-t py-4">
              <span className="font-display cifras text-2xl leading-tight font-black">{year}</span>
              <p className="max-w-[62ch]">{text}</p>
            </li>
          ))}
        </ol>
        <Fuentes items={estadio.sources.slice(0, 2)} />
      </section>
    </Pagina>
  )
}
