import type { ReactNode } from 'react'
import type { TableRow } from '@/lib/queries/seasons'

type MarcoProps = { nombre: string; children: ReactNode }

// Una tabla ancha se desplaza dentro de su marco, también con el teclado.
export function MarcoTabla({ nombre, children }: MarcoProps) {
  return (
    <div role="region" aria-label={nombre} tabIndex={0} className="mt-5 overflow-x-auto">
      <table className="cifras [&_tr]:border-linea w-full text-right [&_td]:px-2.5 [&_td]:py-2.5 [&_th]:px-2.5 [&_th]:py-2.5 [&_tr]:border-b">
        {children}
      </table>
    </div>
  )
}

const COLUMNAS = ['Puntos', 'Jugados', 'Ganados', 'Empatados', 'Perdidos', 'A favor', 'En contra']

// La corta se queda en puntos y partidos jugados.
export function Tabla({ rows, corta }: { rows: TableRow[]; corta?: boolean }) {
  return (
    <MarcoTabla nombre="Clasificación">
      <thead className="text-tinta-suave text-[0.92rem]">
        <tr>
          <th scope="col">Puesto</th>
          <th scope="col" className="text-left">
            Equipo
          </th>
          {(corta ? COLUMNAS.slice(0, 2) : COLUMNAS).map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const own = row.teamId === 'betis'
          return (
            <tr
              key={row.teamId}
              aria-current={own || undefined}
              className={own ? 'bg-verde font-bold text-white' : ''}
            >
              <td>{row.position}</td>
              <th scope="row" className="text-left font-[inherit] whitespace-nowrap">
                {row.name}
              </th>
              <td className="font-bold">{row.points}</td>
              <td>{row.played}</td>
              {!corta && (
                <>
                  <td>{row.won}</td>
                  <td>{row.drawn}</td>
                  <td>{row.lost}</td>
                  <td>{row.goalsFor}</td>
                  <td>{row.goalsAgainst}</td>
                </>
              )}
            </tr>
          )
        })}
      </tbody>
    </MarcoTabla>
  )
}
