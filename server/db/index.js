import { fileURLToPath } from 'node:url'
import * as schema from './schema.js'

const url = process.env.DATABASE_URL
if (!url) {
  throw new Error('DATABASE_URL is not set. Add the Neon connection string to server/.env')
}

let db
if (url === 'memory') {
  // Local dev/tests: a throwaway in-memory Postgres (PGlite) with the migrations applied
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('./migrations', import.meta.url)) })
} else {
  // Neon over HTTP: each query is one stateless request, which suits serverless functions
  const { neon } = await import('@neondatabase/serverless')
  const { drizzle } = await import('drizzle-orm/neon-http')
  db = drizzle(neon(url), { schema })
}

export { db }
export * from './schema.js'
