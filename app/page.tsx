import Image from 'next/image'
import Link from 'next/link'
import { BarrasTemporadas } from '@/components/BarrasTemporadas'
import { Entrada } from '@/components/Entrada'
import { ListaPartidos } from '@/components/FilaPartido'
import { Tabla } from '@/components/Tabla'
import { Telon } from '@/features/banner/Telon'
import { db } from '@/lib/db'
import type { MatchRow } from '@/lib/queries/common'
import { listMatches } from '@/lib/queries/matches'
import { season, seasons, withLeague } from '@/lib/queries/seasons'
import { aniversarios } from '@/lib/queries/today'
import { diaYMes } from '@/lib/texto'
import patio from '@/public/patio.jpg'

const VERBO = { win: 'ganó', draw: 'empató', loss: 'perdió' }

const hoyEnSevilla = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date())

function recuerdo(row: MatchRow) {
  const rival = row.atHome ? row.away.name : row.home.name
  const place = row.neutral ? 'en campo neutral' : row.atHome ? 'en casa' : 'fuera'
  const pens =
    row.wonShootout === null ? '' : `, y ${row.wonShootout ? 'ganó' : 'perdió'} en los penaltis`
  return `En ${row.date!.slice(0, 4)} el Betis ${VERBO[row.result!]} ${row.homeGoals}-${row.awayGoals} ${place} contra ${rival}${pens}.`
}

export default async function HomePage() {
  const [{ rows: latest }, all, { exact, rows: memories }] = await Promise.all([
    listMatches(db, {}, 1),
    seasons(db),
    aniversarios(db, hoyEnSevilla()),
  ])
  const leagues = withLeague(all)
  const current = leagues.at(-1)
  const last = current && (await season(db, current.label))
  const [memory, ...others] = memories

  return (
    <>
      <Telon entrada={latest[0] && <Entrada titulo="Último partido del archivo" row={latest[0]} />}>
        <Image src={patio} alt="" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-[#04140f] to-transparent" />
        <div className="px-margen absolute inset-x-0 bottom-[9svh] flex flex-wrap items-end justify-between gap-x-12 gap-y-6 text-white">
          <div>
            <h2 className="text-[clamp(2.3rem,6vw,4rem)]">La vitrina</h2>
            <p className="mt-3 max-w-[38ch] text-[1.1rem]">
              Una Liga y tres Copas, en un patio de Sevilla de noche.
            </p>
          </div>
          <Link
            href="/vitrina"
            className="bg-albero inline-flex min-h-14 items-center rounded-[4px] px-6 text-lg font-bold text-[#1d1403] hover:bg-[#f0b949]"
          >
            Entrar en la vitrina
          </Link>
        </div>
      </Telon>

      {memory && (
        <section className="bg-verde-hondo sobre-verde px-margen grid items-center gap-x-[clamp(32px,7vw,110px)] gap-y-8 py-[clamp(56px,9vw,120px)] text-white md:grid-cols-[auto_1fr]">
          <p
            aria-hidden="true"
            className="font-display cifras text-[clamp(6rem,21vw,16rem)] leading-[0.78] font-black tracking-tighter"
          >
            {memory.homeGoals}-{memory.awayGoals}
          </p>
          <div>
            <h2 className="text-[clamp(2.1rem,5vw,3.6rem)]">
              {exact ? 'Un' : 'Por estas fechas, un'} {diaYMes(memory.date!)}
            </h2>
            {[memory, ...others].map((row, i) => (
              <p key={row.slug} className={`max-w-[42ch] ${i ? 'mt-3' : 'mt-5 text-[1.2rem]'}`}>
                {recuerdo(row)}{' '}
                <Link
                  href={`/partidos/${row.slug}`}
                  className="inline-block py-2 font-semibold underline underline-offset-4"
                >
                  Ver el partido
                  <span className="sr-only">
                    {' '}
                    contra {row.atHome ? row.away.name : row.home.name}
                  </span>
                </Link>
              </p>
            ))}
          </div>
        </section>
      )}

      {last && (
        <div className="px-margen grid gap-x-[clamp(40px,6vw,96px)] gap-y-14 py-[clamp(56px,9vw,120px)] lg:grid-cols-2">
          <section className="min-w-0">
            <h2>Últimos partidos</h2>
            <ListaPartidos rows={latest.slice(0, 6)} compacta />
            <Link href="/partidos" className="enlace mt-3 inline-flex min-h-11 items-center">
              Todos los partidos
            </Link>
          </section>
          <section className="min-w-0">
            <h2>Así acabó la Liga {last.row.label}</h2>
            <Tabla rows={last.table.slice(0, 8)} corta />
            <Link
              href={`/temporadas/${last.row.label}`}
              className="enlace mt-3 inline-flex min-h-11 items-center"
            >
              La temporada entera
            </Link>
          </section>
        </div>
      )}

      <section className="px-margen pb-[clamp(56px,9vw,120px)]">
        <h2>{leagues.length} temporadas de Liga, una barra cada una</h2>
        <p className="mt-3 mb-6">
          Cuanto más alta, mejor puesto. Toca una para verla entera y desliza para ver las antiguas.
        </p>
        <BarrasTemporadas rows={leagues} />
      </section>
    </>
  )
}
