import type { Metadata } from 'next'
import Link from 'next/link'
import { Pagina } from '@/components/Pagina'
import { Trofeo } from '@/components/Trofeo'
import trophies from '@/data/trophies.json'

export const metadata: Metadata = { title: 'Los cuatro títulos' }

export default function ListaPage() {
  return (
    <Pagina titulo="Los cuatro títulos" intro="Una Liga y tres Copas.">
      <div className="mt-8 grid gap-x-16 md:grid-cols-2">
        {trophies.map((trophy) => (
          <article key={trophy.year} className="border-linea border-t py-8">
            <h2>{trophy.title}</h2>
            <Trofeo trophy={trophy} />
          </article>
        ))}
      </div>
      <Link href="/vitrina" className="enlace inline-flex min-h-11 items-center">
        Ver en 3D
      </Link>
    </Pagina>
  )
}
