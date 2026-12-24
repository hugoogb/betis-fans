import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <div className="px-margen py-16">
      <h1>No encontramos esta página.</h1>
      <p className="mt-5">
        Puedes buscar en{' '}
        <Link href="/partidos" className="enlace">
          todos los partidos
        </Link>
        .
      </p>
    </div>
  )
}
