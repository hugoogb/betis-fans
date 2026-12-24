import type { Metadata } from 'next'
import { Pagina } from '@/components/Pagina'

export const metadata: Metadata = { title: 'Enlaces' }

const ENLACES = [
  [
    'Real Betis Balompié',
    'https://realbetisbalompie.es',
    'Entradas, abonos, tienda y atención al socio.',
  ],
  ['LaLiga', 'https://www.laliga.com', 'Calendario, horarios y clasificación.'],
  ['RFEF', 'https://rfef.es', 'Copa del Rey, árbitros y sanciones.'],
  ['UEFA', 'https://es.uefa.com', 'Competiciones europeas.'],
]

export default function EnlacesPage() {
  return (
    <Pagina
      titulo="Enlaces"
      intro="Las webs oficiales. Aquí no vendemos entradas ni atendemos a socios."
    >
      <ul className="mt-8">
        {ENLACES.map(([name, url, text]) => (
          <li key={url} className="border-linea border-t py-4">
            <a href={url} className="enlace inline-flex min-h-11 items-center text-xl">
              {name}
            </a>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </Pagina>
  )
}
