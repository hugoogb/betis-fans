type Props = {
  source: { name: string; url: string }
  corrections: { field: string; sourceUrl: string }[]
}

export function NotaFuente({ source, corrections }: Props) {
  return (
    <p className="text-tinta-suave mt-14 text-[0.92rem]">
      Datos de{' '}
      <a href={source.url} className="enlace">
        {source.name}
      </a>
      .
      {corrections.map(({ field, sourceUrl }) => (
        <span key={field}>
          {' '}
          Un dato está corregido a mano:{' '}
          <a href={sourceUrl} className="enlace">
            ver la fuente
          </a>
          .
        </span>
      ))}
    </p>
  )
}
