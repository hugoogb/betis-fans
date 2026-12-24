import type { ReactNode } from 'react'

type Props = { titulo: string; intro?: ReactNode; children: ReactNode }

export function Pagina({ titulo, intro, children }: Props) {
  return (
    <div className="px-margen pt-10 pb-20 md:pt-14">
      <h1>{titulo}</h1>
      {intro && <div className="mt-4 max-w-[62ch] text-[1.1rem]">{intro}</div>}
      {children}
    </div>
  )
}
