import { drizzle } from 'drizzle-orm/node-postgres'
import { Client } from 'pg'
import { loadArchive } from './archive'
import { reasonOf, writeArchive } from './write'

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL

if (!connectionString) {
  console.error('Falta DATABASE_URL')
  process.exit(1)
}

const client = new Client({ connectionString })

try {
  const archive = loadArchive()
  await client.connect()
  const { counts, missing } = await writeArchive(drizzle({ client }), archive)
  console.log('Importación terminada', counts)
  if (missing.length) {
    console.log(`Guardados que ya no están en los archivos:\n${missing.join('\n')}`)
  }
} catch (error) {
  console.error(reasonOf(error))
  process.exitCode = 1
} finally {
  await client.end()
}
