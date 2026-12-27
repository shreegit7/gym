import mongoose from 'mongoose'
import { allModels } from './models/index.js'

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/gym'

export function mongoUri() {
  return process.env.MONGODB_URI || DEFAULT_MONGODB_URI
}

export async function connectMongo(uri = mongoUri()) {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  await Promise.all(allModels.map(model => model.createIndexes()))
  return mongoose.connection
}

export function mongoConnection() {
  return mongoose.connection
}

export async function closeMongo() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}
