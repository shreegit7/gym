import { Router } from 'express'
import { HttpError } from '../middleware/HttpError.js'
import { checkIn, list } from '../services/attendance.service.js'

export const attendanceRouter = Router()

function todayLocal() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function parseMemberId(value, field = 'memberId') {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(400, 'Member ID must be a positive integer', field)
  }
  return Number(value)
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

attendanceRouter.post('/checkin', (request, response, next) => {
  try {
    const body = request.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Request body must be an object')
    if (Object.keys(body).some(key => key !== 'memberId')) throw new HttpError(400, 'Unknown field in check-in request')
    response.status(201).json({ data: checkIn(parseMemberId(body.memberId)) })
  } catch (error) { next(error) }
})

attendanceRouter.get('/', (request, response, next) => {
  try {
    const date = request.query.date ?? todayLocal()
    if (!validDate(date)) throw new HttpError(400, 'Date must be YYYY-MM-DD', 'date')
    let memberId
    if (request.query.member_id !== undefined) memberId = parseMemberId(request.query.member_id, 'member_id')
    response.json({ data: list({ date, memberId }) })
  } catch (error) { next(error) }
})
