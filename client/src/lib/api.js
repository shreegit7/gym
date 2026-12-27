const TOKEN_KEY = 'gym.token'
const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || ''

export class ApiError extends Error {
  constructor(message, status, field) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request(method, path, body) {
  const token = getToken()
  const apiPath = path.startsWith('/api') ? path : `/api${path}`
  const response = await fetch(`${API_BASE_URL}${apiPath}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  let payload = {}
  try { payload = await response.json() } catch { /* empty response */ }
  if (response.status === 401) {
    clearToken()
    if (window.location.pathname !== '/login') window.location.assign('/login')
  }
  if (!response.ok) {
    throw new ApiError(payload?.error?.message || 'Something went wrong', response.status, payload?.error?.field)
  }
  return payload.data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
}
