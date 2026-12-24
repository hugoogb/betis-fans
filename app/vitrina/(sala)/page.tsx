import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'La vitrina' }

export default function VitrinaPage() {
  return (
    <div className="rounded-[4px] bg-[#051a13] p-6 md:mr-auto md:w-[23rem] md:self-end md:p-5">
      <h1 id="vitrina" tabIndex={-1} className="text-[2.4rem] outline-none">
        La vitrina
      </h1>
      <p className="mt-3">
        Una Liga y tres Copas. Elige un trofeo para acercarte, arrastra para mirar o toca el suelo
        para andar.
      </p>
      <Link
        href="/vitrina/lista"
        className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        Ver los títulos en una lista
      </Link>
    </div>
  )
}
