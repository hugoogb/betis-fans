import Link from 'next/link'
import type { ReactNode } from 'react'

export function Vacio({ volver, children }: { volver: string; children: ReactNode }) {
  return (
    <div className="mt-10">
      <p className="text-xl font-semibold">{children}</p>
      <Link href={volver} className="enlace inline-flex min-h-11 items-center">
        Quitar filtros
      </Link>
    </div>
  )
}
