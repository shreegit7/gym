import { Router } from 'express'
import { getDashboard } from '../services/dashboard.service.js'

export const dashboardRouter = Router()

dashboardRouter.get('/', (_request, response, next) => {
  try {
    response.json({ data: getDashboard() })
  } catch (error) { next(error) }
})
