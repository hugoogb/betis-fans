import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <>
      <h1>No encontramos esta página.</h1>
      <Link href="/" className="underline">
        Volver al inicio
      </Link>
    </>
  )
}
