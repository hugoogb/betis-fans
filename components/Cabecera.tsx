import Link from 'next/link'
import { SITE_NAME } from '@/lib/site'

const SECCIONES = [
  ['/partidos', 'Partidos'],
  ['/temporadas', 'Temporadas'],
  ['/rivales', 'Rivales'],
  ['/plantilla', 'Plantilla'],
  ['/vitrina', 'Vitrina'],
  ['/historia', 'Historia'],
]

export function Cabecera() {
  return (
    <header className="bg-superficie px-margen flex flex-wrap items-center gap-x-6 py-2">
      <Link href="/" className="font-display flex min-h-11 items-center text-2xl font-black">
        {SITE_NAME}
      </Link>
      <p className="text-tinta-suave text-[0.88rem]">Web no oficial</p>
      <nav aria-label="Principal" className="w-full lg:ml-auto lg:w-auto">
        <ul className="grid grid-cols-3 sm:flex sm:gap-x-6">
          {SECCIONES.map(([href, name]) => (
            <li key={href}>
              <Link
                href={href}
                className="decoration-verde flex min-h-11 items-center font-semibold decoration-3 underline-offset-6 hover:underline"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
