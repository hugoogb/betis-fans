import type { Metadata } from 'next'
import { Cobertura } from '@/components/Cobertura'
import { Pagina } from '@/components/Pagina'
import estadio from '@/data/estadio.json'
import historia from '@/data/historia.json'
import trophies from '@/data/trophies.json'
import { source } from '@/db/schema'
import { db } from '@/lib/db'
import { coverage } from '@/lib/queries/common'

export const metadata: Metadata = { title: 'Fuentes y licencias' }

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
            <li key={id}>
              <a href={url} className="enlace">
                {name}
              </a>
              , licencia {licence}. {credit}.
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <Cobertura rows={covered} />
        </div>
        <p className="mt-3">
          Las clasificaciones y los balances se calculan aquí con esos resultados. Cuando un dato
          falta, lo decimos.
        </p>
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
