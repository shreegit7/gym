import { getUserFromToken } from '../services/auth.service.js'

export function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+(\S+)$/i)
  if (!match) {
    response.status(401).json({ error: { message: 'Unauthorized' } })
    return
  }

  try {
    request.user = getUserFromToken(match[1])
    next()
  } catch {
    response.status(401).json({ error: { message: 'Unauthorized' } })
  }
}
