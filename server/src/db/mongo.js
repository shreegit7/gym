import { connectMongo, closeMongo, mongoConnection, mongoUri } from './connection.js'
import { Counter, Admin, Plan, Member, Attendance, Payment } from './models/index.js'

export { connectMongo, closeMongo, mongoConnection, mongoUri, Admin, Plan, Member, Attendance, Payment }

export async function nextId(name) {
  const counter = await Counter.findOneAndUpdate(
    { name },
    { $inc: { next_id: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  ).lean()
  return counter.next_id
}
