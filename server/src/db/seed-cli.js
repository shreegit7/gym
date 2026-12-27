import { db, initDb } from './index.js'
import { closeMongo, connectMongo, Admin, Plan, Member, Attendance, Payment } from './mongo.js'
import { seedMongo } from './mongo-seed.js'

await connectMongo()
const seededMongo = await seedMongo()
initDb()

const counts = {
  mongoSeeded: seededMongo,
  mongo: {
    admin: await Admin.countDocuments(),
    plans: await Plan.countDocuments(),
    members: await Member.countDocuments(),
    attendance: await Attendance.countDocuments(),
    payments: await Payment.countDocuments(),
  },
  sqlite: {
  admin: db.prepare('SELECT COUNT(*) AS count FROM admin').get().count,
  plans: db.prepare('SELECT COUNT(*) AS count FROM plans').get().count,
  members: db.prepare('SELECT COUNT(*) AS count FROM members').get().count,
  attendance: db.prepare('SELECT COUNT(*) AS count FROM attendance').get().count,
  payments: db.prepare('SELECT COUNT(*) AS count FROM payments').get().count,
  },
}

console.log('Seed complete:', counts)
await closeMongo()
