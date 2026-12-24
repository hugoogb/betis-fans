import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { NotaFuente } from '@/components/NotaFuente'
import penaltis from '@/data/penaltis.json'
import { db } from '@/lib/db'
import { matchDetail, type MatchDetail, type MatchEvent, type Player } from '@/lib/queries/matches'
import { fechaCorta, fechaLarga, minuto, nombreFase, numero, RESULTADO } from '@/lib/texto'

type Props = { params: Promise<{ slug: string }> }

const load = cache((slug: string) => matchDetail(db, slug))

const TARJETA: Record<string, string> = {
  yellow: 'amarilla',
  second_yellow: 'segunda amarilla',
  red: 'roja',
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await load((await params).slug)
  if (!m) return {}
  const score = `${m.home.name} ${m.homeGoals}-${m.awayGoals} ${m.away.name}`
  return { title: m.date ? `${score}, ${fechaCorta(m.date)}` : score }
}

function tanda(m: MatchDetail) {
  if (m.homePens === null || m.awayPens === null) {
    // De algunas tandas solo se sabe quién las ganó.
    const known = penaltis.find(({ match }) => match === m.slug)
    if (!known) return null
    const { name } = known.winner === m.home.id ? m.home : m.away
    return `El ${name} ganó en los penaltis; no sabemos el resultado de la tanda`
  }
  const winner = m.homePens > m.awayPens ? m.home : m.away
  const [high, low] = [m.homePens, m.awayPens].sort((a, b) => b - a)
  return `El ${winner.name} ganó ${high}-${low} en los penaltis`
}

function Eventos({ events, m }: { events: MatchEvent[]; m: MatchDetail }) {
  return (
    <ul className="border-linea mt-4 border-t">
      {events.map((event, i) => {
        const note =
          event.kind === 'own_goal'
            ? 'en propia puerta'
            : event.kind === 'penalty'
              ? 'de penalti'
              : TARJETA[event.kind]
        return (
          <li key={i} className="border-linea flex gap-4 border-b py-2.5">
            <span className="cifras w-14 shrink-0 font-semibold">
              {minuto(event.minute, event.added)}
            </span>
            <span className="min-w-0">
              {event.name}
              {note && `, ${note}`}{' '}
              <span className="text-tinta-suave">
                ({event.teamId === m.home.id ? m.home.name : m.away.name})
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Alineacion({ name, players }: { name: string; players: Player[] }) {
  const list = (starter: boolean) =>
    players
      .filter((player) => player.starter === starter)
      .map((player, i) => (
        <li key={i} className="border-linea border-b py-2">
          {player.personId && (player.starter || player.onMinute !== null) ? (
            <Link href={`/plantilla/${player.personId}`} className="enlace">
              {player.name}
            </Link>
          ) : (
            player.name
          )}
          {player.captain && ' (capitán)'}
          <span className="text-tinta-suave cifras">
            {player.onMinute !== null && ` entró en el ${minuto(player.onMinute, null)}`}
            {player.onMinute !== null && player.offMinute !== null && ' y'}
            {player.offMinute !== null && ` salió en el ${minuto(player.offMinute, null)}`}
          </span>
        </li>
      ))
  return (
    <div>
      <h3>{name}</h3>
      <ul className="mt-3">{list(true)}</ul>
      <h4 className="mt-6 font-bold">Suplentes</h4>
      <ul className="mt-1">{list(false)}</ul>
    </div>
  )
}

export default async function PartidoPage({ params }: Props) {
  const m = await load((await params).slug)
  if (!m) notFound()
  const rival = m.atHome ? m.away : m.home
  const pens = tanda(m)
  const phase = nombreFase(m)
  const onlyScore = !m.goals.length && !m.cards.length && !m.lineups.home.length

  return (
    <article className="px-margen pt-8 pb-20 md:pt-12">
      <div className="bg-superficie shadow-[0_10px_30px_rgb(3_40_20/0.12)] md:grid md:grid-cols-[1fr_18rem]">
        <div className="px-5 py-8 md:px-10 md:py-12">
          <p>
            {m.competition}
            {phase && `, ${phase}`}
          </p>
          <h1 className="mt-5 grid items-center gap-x-8 gap-y-3 text-[clamp(1.7rem,4vw,2.8rem)] md:grid-cols-[1fr_auto_1fr]">
            <span className="min-w-0 wrap-break-word md:text-right">{m.home.name}</span>{' '}
            <span className="cifras text-verde-hondo text-[clamp(4.5rem,11vw,8rem)] leading-[0.85]">
              {m.homeGoals}-{m.awayGoals}
            </span>{' '}
            <span className="min-w-0 wrap-break-word">{m.away.name}</span>
          </h1>
          {pens && <p className="mt-5 text-lg font-semibold">{pens}</p>}
          {m.extraTime && (
            <p className="mt-1">
              Hubo prórroga{m.ninety && `: ${m.ninety.join('-')} a los 90 minutos`}
            </p>
          )}
        </div>
        <dl className="bg-verde-hondo sobre-verde grid content-center gap-4 border-dashed border-white px-5 py-7 text-white max-md:border-t-2 md:border-l-2 md:px-7">
          <div>
            <dt className="sr-only">Resultado</dt>
            <dd className="font-display text-3xl font-black">
              {m.result && RESULTADO[m.result]}
              {pens && ' y penaltis'}
            </dd>
          </div>
          <div>
            <dt className="text-[0.92rem]">Fecha</dt>
            <dd className="font-semibold">
              {m.date ? fechaLarga(m.date) : 'sin dato'}
              {m.localTime && `, ${m.localTime}`}
            </dd>
          </div>
          <div>
            <dt className="text-[0.92rem]">Estadio</dt>
            <dd className="font-semibold">
              {m.venue ? `${m.venue.name}, ${m.venue.city}` : 'sin dato'}
              {m.neutral && <span className="block">Campo neutral</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[0.92rem]">Asistencia</dt>
            <dd className="cifras font-semibold">
              {m.attendance ? numero(m.attendance) : 'sin dato'}
            </dd>
          </div>
        </dl>
      </div>

      {onlyScore && (
        <p className="mt-12">No tenemos goleadores, tarjetas ni alineaciones de este partido.</p>
      )}
      <div className="mt-12 grid gap-x-16 gap-y-12 empty:hidden md:grid-cols-2">
        {m.goals.length > 0 && (
          <section>
            <h2>Goles</h2>
            <Eventos events={m.goals} m={m} />
          </section>
        )}
        {m.cards.length > 0 && (
          <section>
            <h2>Tarjetas</h2>
            <Eventos events={m.cards} m={m} />
          </section>
        )}
      </div>
      {m.lineups.home.length > 0 && (
        <section className="mt-12">
          <h2>Alineaciones</h2>
          <div className="mt-5 grid gap-x-16 gap-y-10 md:grid-cols-2">
            <Alineacion name={m.home.name} players={m.lineups.home} />
            <Alineacion name={m.away.name} players={m.lineups.away} />
          </div>
        </section>
      )}
      {m.officials.length > 0 && (
        <section className="mt-12">
          <h2>Árbitros</h2>
          <p className="mt-3">{m.officials.join(', ')}</p>
        </section>
      )}

      <nav aria-label="Seguir desde aquí" className="mt-12">
        <ul className="grid gap-x-16 md:grid-cols-2">
          {m.previous && (
            <li>
              <Link
                href={`/partidos/${m.previous.slug}`}
                className="enlace inline-flex min-h-11 items-center"
              >
                Partido anterior{m.previous.gap && ' con fecha'}: {m.previous.label}
              </Link>
            </li>
          )}
          {m.next && (
            <li>
              <Link
                href={`/partidos/${m.next.slug}`}
                className="enlace inline-flex min-h-11 items-center"
              >
                Partido siguiente{m.next.gap && ' con fecha'}: {m.next.label}
              </Link>
            </li>
          )}
          <li>
            <Link
              href={`/temporadas/${m.season}`}
              className="enlace inline-flex min-h-11 items-center"
            >
              Temporada {m.season}
            </Link>
          </li>
          <li>
            <Link
              href={`/rivales/${rival.id}`}
              className="enlace inline-flex min-h-11 items-center"
            >
              Todos los partidos contra {rival.name}
            </Link>
          </li>
        </ul>
      </nav>
      <NotaFuente source={m.source} corrections={m.corrections} />
    </article>
  )
}
