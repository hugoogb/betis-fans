import Link from 'next/link'

export function Pie() {
  return (
    <footer className="bg-noche sobre-noche px-margen py-12 text-[0.95rem] text-[#dbe8e0]">
      <nav aria-label="Más páginas">
        <ul className="flex flex-wrap gap-x-7">
          {[
            ['/estadio', 'Estadio'],
            ['/copa-2022', 'El camino de 2022'],
            ['/enlaces', 'Enlaces'],
            ['/fuentes', 'Fuentes y licencias'],
          ].map(([href, name]) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-11 items-center font-semibold text-white underline underline-offset-4"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-5 max-w-[62ch]">
        Web no oficial de aficionados, sin relación con el Real Betis Balompié ni con LaLiga.
      </p>
    </footer>
  )
}
