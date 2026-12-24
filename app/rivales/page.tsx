import type { Metadata } from 'next'
import Link from 'next/link'
import { Cobertura } from '@/components/Cobertura'
import { Pagina } from '@/components/Pagina'
import { MarcoTabla } from '@/components/Tabla'
import { db } from '@/lib/db'
import { coverage } from '@/lib/queries/common'
import { rivals } from '@/lib/queries/rivals'

export const metadata: Metadata = { title: 'Rivales' }

export default async function RivalesPage() {
  const [rows, covered] = await Promise.all([rivals(db), coverage(db)])
  return (
    <Pagina titulo="Rivales" intro={<Cobertura rows={covered} />}>
      <MarcoTabla nombre="Balance contra cada rival">
        <thead className="text-tinta-suave text-[0.92rem]">
          <tr>
            <th scope="col" className="text-left">
              Rival
            </th>
            <th scope="col">Jugados</th>
            <th scope="col">Ganados</th>
            <th scope="col">Empatados</th>
            <th scope="col">Perdidos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="text-left">
                <Link href={`/rivales/${row.id}`} className="enlace">
                  {row.name}
                </Link>
              </th>
              <td>{row.played}</td>
              <td>{row.won}</td>
              <td>{row.drawn}</td>
              <td>{row.lost}</td>
            </tr>
          ))}
        </tbody>
      </MarcoTabla>
    </Pagina>
  )
}
