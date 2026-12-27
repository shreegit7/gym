import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearToken, getToken, setToken } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    if (!getToken()) { setLoading(false); return () => { alive = false } }
    api.get('/auth/me').then((me) => { if (alive) setUser(me) }).catch(() => { if (alive) { clearToken(); setUser(null) } }).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])
  const value = useMemo(() => ({ user, loading, async login(username, password) { const result = await api.post('/auth/login', { username, password }); setToken(result.token); setUser(result.user); return result.user }, logout() { clearToken(); setUser(null) } }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
