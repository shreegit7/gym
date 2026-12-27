import { Router } from 'express'
import { login } from '../services/auth.service.js'
import { HttpError } from '../middleware/HttpError.js'

export const loginRouter = Router()
export const authRouter = Router()

loginRouter.post('/login', (request, response, next) => {
  try {
    const { username, password } = request.body ?? {}
    if (typeof username !== 'string' || !username.trim()) {
      throw new HttpError(400, 'Username is required', 'username')
    }
    if (typeof password !== 'string' || !password) {
      throw new HttpError(400, 'Password is required', 'password')
    }
    response.json({ data: login(username.trim(), password) })
  } catch (error) {
    next(error)
  }
})

authRouter.get('/me', (request, response) => {
  const { id, username, name } = request.user
  response.json({ data: { id, username, name } })
})
