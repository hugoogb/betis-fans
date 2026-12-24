import type { Metadata } from 'next'
import { Asap, Sansita } from 'next/font/google'
import type { ReactNode } from 'react'
import { Cabecera } from '@/components/Cabecera'
import { Pie } from '@/components/Pie'
import { SITE_NAME } from '@/lib/site'
import './globals.css'

export const dynamic = 'force-dynamic'

const asap = Asap({ subsets: ['latin'], variable: '--font-asap' })
const sansita = Sansita({ subsets: ['latin'], weight: ['800', '900'], variable: '--font-sansita' })

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: 'Partidos, temporadas, rivales y títulos del Betis. Web no oficial de aficionados.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${asap.variable} ${sansita.variable}`}>
      <body className="flex min-h-svh flex-col">
        <a
          href="#contenido"
          className="bg-verde-hondo sr-only z-10 p-3 text-white focus:not-sr-only focus:absolute"
        >
          Saltar al contenido
        </a>
        <Cabecera />
        <main id="contenido" tabIndex={-1} className="grow outline-none">
          {children}
        </main>
        <Pie />
      </body>
    </html>
  )
}
