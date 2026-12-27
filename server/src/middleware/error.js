import { HttpError } from './HttpError.js'

export function errorMiddleware(error, _request, response, _next) {
  const malformedJson = error?.type === 'entity.parse.failed' && error?.status === 400
  const status = error instanceof HttpError ? error.status : malformedJson ? 400 : 500
  const body = { message: status === 500 ? 'Internal server error' : malformedJson ? 'Invalid JSON body' : error.message }
  if (error instanceof HttpError && error.field !== undefined) body.field = error.field
  if (status === 500) console.error(error)
  response.status(status).json({ error: body })
}
