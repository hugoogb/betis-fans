import Image from 'next/image'
import type { ReactNode } from 'react'
import trophies from '@/data/trophies.json'
import { Sala } from '@/features/vitrina/Sala'
import patio from '@/public/patio.jpg'

const rows = trophies.map(({ year, title }) => ({ year: String(year), title }))

export default function SalaLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-noche sobre-noche relative isolate text-white md:h-[calc(100svh-3.75rem)] md:min-h-[42rem]">
      <div className="absolute inset-x-0 top-0 -z-10 h-[62svh] md:h-full">
        <Image src={patio} alt="" fill sizes="100vw" className="object-cover opacity-60" />
      </div>
      <Sala trophies={rows} />
      <div className="px-margen pointer-events-none relative py-6 *:pointer-events-auto md:absolute md:inset-0 md:flex md:items-center md:justify-end md:py-8">
        {children}
      </div>
    </div>
  )
}
