import type { Metadata } from 'next'
import Link from 'next/link'
import { Fuentes } from '@/components/Fuentes'
import { Pagina } from '@/components/Pagina'
import historia from '@/data/historia.json'

export const metadata: Metadata = { title: 'Historia' }

export default function HistoriaPage() {
  return (
    <Pagina titulo="Historia" intro="Del Sevilla Balompié de 1907 a la Liga de Campeones de hoy.">
      <ol className="mt-10">
        {historia.entries.map(({ year, title, text, link }) => (
          <li
            key={year}
            className="border-linea grid gap-x-10 gap-y-1 border-t py-7 md:grid-cols-[11rem_1fr]"
          >
            <p className="font-display text-verde-hondo cifras text-[clamp(2.6rem,6vw,4rem)] leading-none font-black">
              {year}
            </p>
            <div className="max-w-[62ch]">
              <h2>{title}</h2>
              <p className="mt-2">{text}</p>
              {link && (
                <Link href={link[0]} className="enlace inline-flex min-h-11 items-center">
                  {link[1]}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <Fuentes items={[historia.source]} />
    </Pagina>
  )
}
