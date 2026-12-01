import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'

export default function RequireAuth() {
  const { session, profile } = useAuth()

  // Still checking: show nothing instead of flashing the login screen.
  if (session === undefined || (session && profile === undefined)) return null

  if (!session) return <Navigate to="/login" replace />
  if (!profile) return <Navigate to="/username" replace />

  return <Outlet />
}