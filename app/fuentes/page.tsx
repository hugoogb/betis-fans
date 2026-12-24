import type { Metadata } from 'next'
import { Cobertura } from '@/components/Cobertura'
import { Pagina } from '@/components/Pagina'
import estadio from '@/data/estadio.json'
import historia from '@/data/historia.json'
import trophies from '@/data/trophies.json'
import wikipedia from '@/data/wikipedia/SOURCE.json'
import { source } from '@/db/schema'
import { db } from '@/lib/db'
import { coverage } from '@/lib/queries/common'

export const metadata: Metadata = { title: 'Fuentes y licencias' }

const LICENCIAS: Record<string, string> = {
  'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.es',
  'ODC-By-1.0': 'https://opendatacommons.org/licenses/by/1-0/',
  'CC-BY-SA-4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.es',
}

const APORTA: Record<string, string> = {
  openfootball: 'Liga desde 2012-13, Copa desde 2020-21 y Europa desde 2021-22',
  schochastics: 'Primera antes de 2012-13 y Europa antes de 2021-22',
  wikipedia: 'Segunda antes de 2014-15 y el orden final de las ligas antiguas',
  rsssf: 'Copa hasta 2019-20, Copa de la Liga y Supercopa de 2005',
}

const FALTA = [
  'La Liga de los siete años en Tercera, de 1947-48 a 1953-54.',
  'La Copa antes de 1925-26, los campeonatos regionales y las promociones entre categorías.',
  'Las fechas de Segunda antes de 2014-15 y las de algunos partidos de Copa.',
  'Las jornadas antes de 2012-13.',
  'Los goleadores, las alineaciones y la asistencia, salvo en la Liga 2025-26.',
  'El resultado de siete tandas de penaltis. Sí sabemos quién las ganó.',
]

const articulos = Object.entries(wikipedia.revisions).map(([title, revision]) => [
  title,
  `https://es.wikipedia.org/w/index.php?oldid=${revision}`,
])

function Lista({ items }: { items: string[][] }) {
  return (
    <ul className="mt-3">
      {items.map(([name, url]) => (
        <li key={url}>
          <a href={url} className="enlace inline-flex min-h-11 items-center">
            {name}
          </a>
        </li>
      ))}
    </ul>
  )
}

export default async function FuentesPage() {
  const [sources, covered] = await Promise.all([
    db.select().from(source).orderBy(source.name),
    coverage(db),
  ])
  return (
    <Pagina titulo="Fuentes y licencias">
      <section className="mt-10 max-w-[62ch]">
        <h2>Partidos</h2>
        <ul className="mt-3">
          {sources.map(({ id, name, licence, url, credit }) => (
            <li key={id} className="mt-3">
              <a href={url} className="enlace">
                {name}
              </a>
              : {APORTA[id]}. {credit}. Licencia:{' '}
              {LICENCIAS[licence] ? (
                <a href={LICENCIAS[licence]} className="enlace">
                  {licence}
                </a>
              ) : (
                licence.toLowerCase()
              )}
              .
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <Cobertura rows={covered} />
        </div>
        <p className="mt-3">
          Hemos unificado los nombres de los equipos y corregido dos marcadores con otras fuentes.
          Los datos de Wikipedia se pueden reutilizar con su misma licencia.
        </p>
        <p className="mt-3">
          Los balances y los puntos se calculan aquí con esos resultados. Antes de 2012-13, el orden
          de cada clasificación es el publicado en Wikipedia.
        </p>
        <details className="mt-3">
          <summary className="enlace min-h-11 cursor-pointer content-center">
            Los {articulos.length} artículos de Wikipedia
          </summary>
          <Lista items={articulos} />
        </details>
        <h3 className="mt-8">Qué falta</h3>
        <ul className="mt-3 list-disc pl-5">
          {FALTA.map((text) => (
            <li key={text} className="mt-1">
              {text}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-12">
        <h2>Títulos</h2>
        {trophies.map(({ year, title, sources }) => (
          <div key={year} className="mt-5">
            <h3>{title}</h3>
            <Lista items={sources} />
          </div>
        ))}
      </section>
      <section className="mt-12">
        <h2>Historia y estadio</h2>
        <Lista
          items={[
            historia.source,
            ...estadio.sources.filter(([, url]) => url !== historia.source[1]),
          ]}
        />
      </section>
      <section className="mt-12 max-w-[62ch]">
        <h2>Aviso</h2>
        <p className="mt-3">
          Esta web la hacen aficionados. No tiene relación con el Real Betis Balompié ni con LaLiga.
          No usa escudos, equipaciones ni fotos de jugadores. Los trofeos en 3D son diseños propios,
          no réplicas.
        </p>
      </section>
    </Pagina>
  )
}
