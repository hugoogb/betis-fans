import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import type { Database } from '@/db/types'

export async function createTestDb(client = new PGlite()): Promise<Database> {
  const db = drizzle({ client })
  await migrate(db, { migrationsFolder: 'migrations' })
  return db
}
