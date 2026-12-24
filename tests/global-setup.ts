import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import type { TestProject } from 'vitest/node'
import { loadArchive } from '@/import/archive'
import { writeArchive, type ImportReport } from '@/import/write'
import { createTestDb } from './db'

declare module 'vitest' {
  export interface ProvidedContext {
    archive: string
    report: ImportReport
  }
}

// Importar el archivo tarda segundos: se hace una vez y cada prueba abre una copia.
export default async function setup(project: TestProject) {
  const folder = await mkdtemp(join(tmpdir(), 'betis-fans-'))
  const path = join(folder, 'archive.tar')
  const client = new PGlite()
  const report = await writeArchive(await createTestDb(client), loadArchive())
  const dump = await client.dumpDataDir('none')
  await client.close()
  await writeFile(path, Buffer.from(await dump.arrayBuffer()))
  project.provide('archive', path)
  project.provide('report', report)
  return () => rm(folder, { recursive: true })
}
