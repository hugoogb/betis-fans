import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Client } from 'pg'

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL

if (!connectionString) {
  console.error('Falta DATABASE_URL')
  process.exit(1)
}

const client = new Client({ connectionString })

try {
  await client.connect()
  await migrate(drizzle({ client }), { migrationsFolder: 'migrations' })
  console.log('Migraciones aplicadas')
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  await client.end()
}
