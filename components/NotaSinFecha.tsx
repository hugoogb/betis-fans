import type { MatchRow } from '@/lib/queries/common'

export function NotaSinFecha({ rows, children }: { rows: MatchRow[]; children: string }) {
  if (rows.every((row) => row.date)) return null
  return <p className="text-tinta-suave mt-3 max-w-[62ch] text-[0.92rem]">{children}</p>
}
