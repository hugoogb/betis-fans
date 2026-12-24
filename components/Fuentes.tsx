export function Fuentes({ items }: { items: string[][] }) {
  return (
    <p className="text-tinta-suave mt-4 text-[0.92rem]">
      {items.length === 1 ? 'Fuente: ' : 'Fuentes: '}
      {items.map(([name, url], i) => (
        <span key={url}>
          {i > 0 && '; '}
          <a href={url} className="enlace">
            {name}
          </a>
        </span>
      ))}
      .
    </p>
  )
}
