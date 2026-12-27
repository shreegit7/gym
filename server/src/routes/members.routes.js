import { Router } from 'express'
import { HttpError } from '../middleware/HttpError.js'
import { archive, create, getById, list, update } from '../services/members.service.js'
import { renew } from '../services/renewals.service.js'

export const membersRouter = Router()
const fields = ['name', 'phone', 'email', 'gender', 'joinDate', 'photoUrl', 'notes', 'planId', 'membershipStart', 'membershipEnd']

function validate(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Request body must be an object')
  for (const key of Object.keys(body)) if (!fields.includes(key)) throw new HttpError(400, `Unknown field: ${key}`, key)
  const has = key => Object.hasOwn(body, key)
  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) throw new HttpError(400, 'Name must be 2–60 characters', 'name')
  }
  if (!partial || has('phone')) {
    if (typeof body.phone !== 'string' || body.phone.length < 7 || body.phone.length > 15 || !/^[\d+\- ]+$/.test(body.phone)) throw new HttpError(400, 'Phone must be 7–15 characters using digits, +, - or spaces', 'phone')
  }
  if (has('email') && body.email != null && body.email !== '' && (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) throw new HttpError(400, 'Email must be valid', 'email')
  if (has('gender') && body.gender != null && !['male', 'female', 'other'].includes(body.gender)) throw new HttpError(400, 'Gender must be male, female or other', 'gender')
  for (const key of ['joinDate', 'membershipStart', 'membershipEnd']) {
    if (has(key) && body[key] != null) {
      const validFormat = typeof body[key] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body[key])
      const parsed = validFormat ? new Date(`${body[key]}T00:00:00Z`) : null
      if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== body[key]) throw new HttpError(400, `${key} must be YYYY-MM-DD`, key)
    }
  }
  if (has('planId') && body.planId != null && (!Number.isSafeInteger(body.planId) || body.planId < 1)) throw new HttpError(400, 'Plan ID must be a positive integer', 'planId')
  for (const key of ['photoUrl', 'notes']) if (has(key) && body[key] != null && typeof body[key] !== 'string') throw new HttpError(400, `${key} must be a string`, key)
  if (has('name')) body.name = body.name.trim()
  return body
}

function parseId(value) {
  if (!/^\d+$/.test(value) || Number(value) < 1 || !Number.isSafeInteger(Number(value))) throw new HttpError(404, 'Member not found')
  return Number(value)
}

function validateRenewal(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Request body must be an object')
  if (Object.keys(body).some(key => key !== 'planId')) throw new HttpError(400, 'Unknown field in renewal request')
  if (!Number.isSafeInteger(body.planId) || body.planId < 1) throw new HttpError(400, 'Plan ID must be a positive integer', 'planId')
  return body.planId
}

membersRouter.get('/', (request, response, next) => {
  try {
    const { search = '', status, page = '1', limit = '20' } = request.query
    if (typeof search !== 'string') throw new HttpError(400, 'Search must be a string', 'search')
    if (status !== undefined && !['active', 'expired', 'expiring', 'archived'].includes(status)) throw new HttpError(400, 'Invalid status', 'status')
    const p = Number(page), l = Number(limit)
    if (!/^\d+$/.test(String(page)) || !Number.isSafeInteger(p) || p < 1) throw new HttpError(400, 'Page must be a positive integer', 'page')
    if (!/^\d+$/.test(String(limit)) || !Number.isSafeInteger(l) || l < 1 || l > 100) throw new HttpError(400, 'Limit must be between 1 and 100', 'limit')
    response.json({ data: list({ search, status, page: p, limit: l }) })
  } catch (error) { next(error) }
})

membersRouter.post('/', (request, response, next) => {
  try { response.status(201).json({ data: create(validate(request.body)) }) } catch (error) { next(error) }
})

membersRouter.post('/:id/renew', (request, response, next) => {
  try { response.json({ data: renew(parseId(request.params.id), validateRenewal(request.body)) }) } catch (error) { next(error) }
})

membersRouter.get('/:id', (request, response, next) => {
  try { response.json({ data: getById(parseId(request.params.id)) }) } catch (error) { next(error) }
})

membersRouter.patch('/:id', (request, response, next) => {
  try {
    const id = parseId(request.params.id)
    // Resolve missing ids before validating the body, matching PATCH semantics.
    getById(id)
    const changes = validate(request.body, true)
    if (Object.keys(changes).length === 0) throw new HttpError(400, 'At least one field is required')
    response.json({ data: update(id, changes) })
  } catch (error) { next(error) }
})

membersRouter.delete('/:id', (request, response, next) => {
  try { response.json({ data: archive(parseId(request.params.id)) }) } catch (error) { next(error) }
})
