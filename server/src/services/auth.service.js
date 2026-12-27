import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../db/index.js'
import { HttpError } from '../middleware/HttpError.js'

const JWT_SECRET = process.env.JWT_SECRET || 'gym-development-secret-change-me'
const TOKEN_LIFETIME = '7d'

export function login(username, password) {
  const admin = db.prepare(
    'SELECT id, username, password_hash, name FROM admin WHERE username = ?',
  ).get(username)

  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    throw new HttpError(401, 'Invalid username or password')
  }

  const user = { id: admin.id, username: admin.username, name: admin.name }
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: TOKEN_LIFETIME })
  return { token, user }
}

export function getUserFromToken(token) {
  try {
    const user = jwt.verify(token, JWT_SECRET)
    if (
      !user ||
      typeof user !== 'object' ||
      !Number.isSafeInteger(user.id) ||
      typeof user.username !== 'string' ||
      !user.username ||
      typeof user.name !== 'string' ||
      !user.name
    ) {
      throw new Error('Invalid token payload')
    }
    return { id: user.id, username: user.username, name: user.name }
  } catch {
    throw new HttpError(401, 'Unauthorized')
  }
}
