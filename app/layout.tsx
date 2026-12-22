import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'betis-fans',
  description: 'Web no oficial de aficionados del Betis.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="flex min-h-svh flex-col">
        <main className="grow p-6">{children}</main>
        <footer className="p-6">
          Web no oficial de aficionados, sin relación con el Real Betis Balompié ni con LaLiga.
        </footer>
      </body>
    </html>
  )
}
