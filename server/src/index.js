import 'dotenv/config'
import app from './app.js'
import { initDb } from './db/index.js'
import { closeMongo, connectMongo } from './db/mongo.js'
import { seedMongo } from './db/mongo-seed.js'

const port = Number(process.env.PORT || 4000)

const server = await (async () => {
  await connectMongo()
  const seeded = await seedMongo()
  initDb()
  console.log(seeded ? 'Mongo database ready (seeded)' : 'Mongo database ready')
  return app.listen(port, '0.0.0.0', () => console.log(`Server listening on port ${port}`))
})().catch(async error => {
  console.error('MongoDB connection failed:', error.message)
  await closeMongo()
  process.exitCode = 1
})

async function shutdown(signal) {
  if (server) server.close(async () => { await closeMongo(); process.exit(0) })
  else await closeMongo()
  console.log(`Received ${signal}; shutting down`)
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))
