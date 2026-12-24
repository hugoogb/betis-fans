import Link from 'next/link'
import type trophies from '@/data/trophies.json'

type Trophy = (typeof trophies)[number]

// Lo que se cuenta de un título; el encabezado lo pone cada página.
export function Trofeo({
  trophy: { year, season, match, result, summary, facts, sources },
}: {
  trophy: Trophy
}) {
  return (
    <>
      <p className="font-display text-verde-hondo mt-3 text-xl leading-tight font-black">
        {result}
      </p>
      <p className="mt-3">{summary}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-tinta-suave">{name}</dt>
            <dd className="cifras font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 flex flex-wrap gap-x-5">
        <Link
          href={year === 2022 ? '/copa-2022' : `/partidos/${match}`}
          className="enlace inline-flex min-h-11 items-center"
        >
          {year === 2022 ? 'Los ocho partidos' : 'El partido'}
        </Link>
        <Link href={`/temporadas/${season}`} className="enlace inline-flex min-h-11 items-center">
          La temporada
        </Link>
      </p>
      <p className="text-tinta-suave mt-3 text-[0.88rem]">
        Fuentes:{' '}
        {sources.map(([name, url], i) => (
          <span key={url}>
            {i > 0 && ' y '}
            <a href={url} className="underline">
              {name}
            </a>
          </span>
        ))}
      </p>
    </>
  )
}
