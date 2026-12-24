import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { inject } from 'vitest'
import type { Database } from '@/db/types'

export async function openArchive(): Promise<Database> {
  const loadDataDir = new Blob([await readFile(inject('archive'))])
  return drizzle({ client: new PGlite({ loadDataDir }) })
}
