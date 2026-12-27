import { Router } from 'express'
import { HttpError } from '../middleware/HttpError.js'
import { assertPlanExists, createPlan, deletePlan, listPlans, updatePlan } from '../services/plans.service.js'

export const plansRouter = Router()

function validatePlan(body, { partial = false } = {}) {
  const data = body ?? {}
  const allowed = ['name', 'durationMonths', 'price', 'active']
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'Request body must be an object')
  }
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) throw new HttpError(400, `Unknown field: ${key}`, key)
  }
  if (!partial || Object.hasOwn(data, 'name')) {
    if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 40) {
      throw new HttpError(400, 'Name must be 2–40 characters', 'name')
    }
  }
  if (!partial || Object.hasOwn(data, 'durationMonths')) {
    if (!Number.isSafeInteger(data.durationMonths) || data.durationMonths < 1) {
      throw new HttpError(400, 'Duration must be an integer of at least 1', 'durationMonths')
    }
  }
  if (!partial || Object.hasOwn(data, 'price')) {
    if (!Number.isSafeInteger(data.price) || data.price < 0) {
      throw new HttpError(400, 'Price must be a non-negative integer', 'price')
    }
  }
  if (Object.hasOwn(data, 'active') && typeof data.active !== 'boolean') {
    throw new HttpError(400, 'Active must be a boolean', 'active')
  }
  return data
}

function parseId(value) {
  if (!/^\d+$/.test(value) || Number(value) < 1 || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(404, 'Plan not found')
  }
  return Number(value)
}

plansRouter.get('/', (_request, response, next) => {
  try { response.json({ data: listPlans() }) } catch (error) { next(error) }
})

plansRouter.post('/', (request, response, next) => {
  try { response.status(201).json({ data: createPlan(validatePlan(request.body)) }) } catch (error) { next(error) }
})

plansRouter.patch('/:id', (request, response, next) => {
  try {
    const id = parseId(request.params.id)
    assertPlanExists(id)
    const changes = validatePlan(request.body, { partial: true })
    if (Object.keys(changes).length === 0) throw new HttpError(400, 'At least one field is required')
    response.json({ data: updatePlan(id, changes) })
  } catch (error) { next(error) }
})

plansRouter.delete('/:id', (request, response, next) => {
  try {
    deletePlan(parseId(request.params.id))
    response.json({ data: { id: Number(request.params.id), deleted: true } })
  } catch (error) { next(error) }
})
