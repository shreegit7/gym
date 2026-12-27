import { Router } from 'express'
import { HttpError } from '../middleware/HttpError.js'
import { listPayments } from '../services/payments.service.js'

export const paymentsRouter = Router()

paymentsRouter.get('/', (request, response, next) => {
  try {
    const search = request.query.search ?? ''
    if (typeof search !== 'string') throw new HttpError(400, 'Search must be a string', 'search')
    response.json({ data: listPayments(search) })
  } catch (error) { next(error) }
})

paymentsRouter.all('/', (_request, _response, next) => next(new HttpError(405, 'Method not allowed')))
