import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'

const testUri = process.env.MONGODB_TEST_URI

if (!testUri) {
  test('requires MONGODB_TEST_URI', () => {
    throw new Error('MONGODB_TEST_URI is required; refusing to test against an unknown database')
  })
} else {
  const databaseName = new URL(testUri).pathname.replace(/^\//, '')
  assert.match(databaseName, /test/i, 'MONGODB_TEST_URI database name must contain "test"')

  const { connectMongo, closeMongo, mongoConnection } = await import('../src/db/connection.js')
  const { Admin, Plan, Member, Attendance, Payment, Counter, allModels } = await import('../src/db/models/index.js')
  const { seedMongo } = await import('../src/db/mongo-seed.js')
  const { nextId } = await import('../src/db/mongo.js')

  before(async () => {
    await connectMongo(testUri)
    await mongoConnection().dropDatabase()
    await Promise.all(allModels.map(model => model.createIndexes()))
  })

  after(async () => {
    await mongoConnection().dropDatabase()
    await closeMongo()
  })

  test('connects, creates the seeded dataset, and is idempotent', async () => {
    assert.equal(await seedMongo(), true)
    assert.equal(await seedMongo(), false)
    assert.equal(await Admin.countDocuments(), 1)
    assert.equal(await Plan.countDocuments(), 3)
    assert.equal(await Member.countDocuments(), 25)
    assert.ok(await Attendance.countDocuments() > 0)
    assert.equal(await Payment.countDocuments(), 40)
    assert.equal(await Counter.countDocuments(), 5)
  })

  test('enforces the unique phone and one-check-in-per-day indexes', async () => {
    const memberIndexes = await Member.listIndexes()
    const attendanceIndexes = await Attendance.listIndexes()
    assert.ok(memberIndexes.some(index => index.unique && index.name === 'phone_1'))
    assert.ok(attendanceIndexes.some(index => index.unique && index.name === 'member_id_1_local_date_1'))
  })

  test('allocates numeric IDs above imported or seeded records', async () => {
    assert.equal(await nextId('members'), 26)
    assert.equal(await nextId('members'), 27)
  })
}
