import mongoose from 'mongoose'
import { GENDERS, PAYMENT_METHODS, PAYMENT_STATUS } from '../constants.js'

const options = { versionKey: false }

const adminSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  username: { type: String, required: true, unique: true, trim: true },
  password_hash: { type: String, required: true },
  name: { type: String, required: true },
}, { ...options, collection: 'admin' })

const planSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  name: { type: String, required: true },
  duration_months: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
  active: { type: Boolean, required: true, default: true },
}, { ...options, collection: 'plans' })

const memberSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, default: null },
  gender: { type: String, enum: [...GENDERS, null], default: null },
  join_date: { type: String, required: true },
  photo_url: { type: String, default: null },
  notes: { type: String, default: null },
  plan_id: { type: Number, default: null },
  membership_start: { type: String, default: null },
  membership_end: { type: String, default: null },
  archived: { type: Boolean, required: true, default: false },
  created_at: { type: String, required: true },
}, { ...options, collection: 'members' })
memberSchema.index({ archived: 1, membership_end: 1 })

const attendanceSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  member_id: { type: Number, required: true, min: 1 },
  check_in_at: { type: String, required: true },
  local_date: { type: String, required: true },
}, { ...options, collection: 'attendance' })
attendanceSchema.index({ local_date: 1 })
attendanceSchema.index({ member_id: 1 })
attendanceSchema.index({ member_id: 1, local_date: 1 }, { unique: true })

const paymentSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  member_id: { type: Number, required: true, min: 1 },
  plan_id: { type: Number, required: true, min: 1 },
  amount: { type: Number, required: true, min: 0 },
  method: { type: String, required: true, enum: PAYMENT_METHODS },
  paid_at: { type: String, required: true },
  status: { type: String, required: true, enum: PAYMENT_STATUS },
}, { ...options, collection: 'payments' })
paymentSchema.index({ member_id: 1 })
paymentSchema.index({ paid_at: 1 })

const counterSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  next_id: { type: Number, required: true, min: 0, default: 0 },
}, { ...options, collection: 'counters' })

function model(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema)
}

export const Admin = model('Admin', adminSchema)
export const Plan = model('Plan', planSchema)
export const Member = model('Member', memberSchema)
export const Attendance = model('Attendance', attendanceSchema)
export const Payment = model('Payment', paymentSchema)
export const Counter = model('Counter', counterSchema)

export const allModels = [Admin, Plan, Member, Attendance, Payment, Counter]
