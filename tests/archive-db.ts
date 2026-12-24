import type { Database } from '@/db/types'
import { loadArchive } from '@/import/archive'
import { writeArchive } from '@/import/write'
import { createTestDb } from './db'

export async function createArchiveDb(): Promise<Database> {
  const db = await createTestDb()
  await writeArchive(db, loadArchive())
  return db
}
