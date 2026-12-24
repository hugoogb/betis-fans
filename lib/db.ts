import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Sin límite, una base inalcanzable deja al visitante esperando en vez de ver el error.
  connectionTimeoutMillis: 5000,
})

export const db = drizzle({ client: pool })
