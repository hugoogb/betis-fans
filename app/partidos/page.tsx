import type { Metadata } from 'next'
import Link from 'next/link'
import { Balance } from '@/components/Balance'
import { Cobertura } from '@/components/Cobertura'
import { ListaPartidos } from '@/components/FilaPartido'
import { NotaSinFecha } from '@/components/NotaSinFecha'
import { Pagina } from '@/components/Pagina'
import { Vacio } from '@/components/Vacio'
import { db } from '@/lib/db'
import { coverage } from '@/lib/queries/common'
import {
  filterOptions,
  listMatches,
  parseFilters,
  type Filters,
  type Params,
} from '@/lib/queries/matches'

export const metadata: Metadata = { title: 'Partidos' }

const CAMPOS = [
  { id: 'casa', name: 'En casa' },
  { id: 'fuera', name: 'Fuera' },
  { id: 'neutral', name: 'Neutral' },
]
const RESULTADOS = [
  { id: 'ganado', name: 'Ganados' },
  { id: 'empatado', name: 'Empatados' },
  { id: 'perdido', name: 'Perdidos' },
]

const address = (filters: Filters, page: number) => {
  const query = new URLSearchParams(filters)
  if (page > 1) query.set('pagina', String(page))
  return query.size ? `/partidos?${query}` : '/partidos'
}

export default async function PartidosPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [options, covered] = await Promise.all([filterOptions(db), coverage(db)])
  const { filters, page: asked } = parseFilters(await searchParams, options)
  const { rows, summary, page, pages } = await listMatches(db, filters, asked)

  const fields = [
    {
      key: 'temporada',
      label: 'Temporada',
      all: 'Todas',
      items: options.temporadas.map((label) => ({ id: label, name: label })),
    },
    { key: 'competicion', label: 'Competición', all: 'Todas', items: options.competiciones },
    { key: 'rival', label: 'Rival', all: 'Todos', items: options.rivales },
    { key: 'campo', label: 'Campo', all: 'Todos', items: CAMPOS },
    { key: 'resultado', label: 'Resultado', all: 'Todos', items: RESULTADOS },
  ] as const

  return (
    <Pagina titulo="Partidos" intro={<Cobertura rows={covered} />}>
      {/* La clave reinicia los desplegables al cambiar de dirección. */}
      <form
        key={address(filters, 1)}
        method="get"
        className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-[repeat(5,minmax(0,1fr))_auto] md:items-end"
      >
        {fields.map(({ key, label, all, items }) => (
          <label key={key} className="min-w-0 font-semibold">
            {label}
            <select
              name={key}
              defaultValue={filters[key] ?? ''}
              className="border-tinta-suave bg-superficie mt-1 block h-12 w-full rounded-[4px] border px-2 font-normal"
            >
              <option value="">{all}</option>
              {items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button className="bg-verde-hondo h-12 self-end rounded-[4px] px-5 font-semibold text-white hover:bg-[#03451f]">
          Ver partidos
        </button>
      </form>

      <div className="mt-10">
        <Balance summary={summary} />
      </div>
      <NotaSinFecha rows={rows}>
        No sabemos la fecha de algunos partidos. Van al final de su temporada, sin orden de juego.
      </NotaSinFecha>
      {rows.length ? (
        <ListaPartidos rows={rows} />
      ) : (
        <Vacio volver="/partidos">No hay partidos con estos filtros.</Vacio>
      )}

      {pages > 1 && (
        <nav aria-label="Páginas" className="mt-6 flex flex-wrap items-center gap-x-6">
          {page > 2 && (
            <Link href={address(filters, 1)} className="enlace inline-flex min-h-11 items-center">
              Primera
            </Link>
          )}
          {page > 1 && (
            <Link
              href={address(filters, page - 1)}
              className="enlace inline-flex min-h-11 items-center"
            >
              Más recientes
            </Link>
          )}
          <span className="cifras">
            Página {page} de {pages}
          </span>
          {page < pages && (
            <Link
              href={address(filters, page + 1)}
              className="enlace inline-flex min-h-11 items-center"
            >
              Más antiguos
            </Link>
          )}
          {page < pages - 1 && (
            <Link
              href={address(filters, pages)}
              className="enlace inline-flex min-h-11 items-center"
            >
              Última
            </Link>
          )}
        </nav>
      )}
    </Pagina>
  )
}
