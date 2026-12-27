import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { seedDatabase } from './seed.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(here, '../../data')
const dbPath = process.env.DB_PATH || path.join(dataDir, 'gym.db')
const schemaPath = path.join(here, 'schema.sql')

fs.mkdirSync(dataDir, { recursive: true })

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

/**
 * Applies the schema and seeds the database when it is empty.
 * Safe to call more than once: seeding is skipped when the admin exists.
 */
export function initDb() {
  db.exec(fs.readFileSync(schemaPath, 'utf8'))
  const seeded = seedDatabase(db)
  console.log(seeded ? 'Database ready (seeded)' : 'Database ready')
  return db
}
