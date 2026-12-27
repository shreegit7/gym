import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Skeleton } from './Skeleton.jsx'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <main className="auth-loading"><Skeleton className="loading-panel" /></main>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
