import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'

export default function RequireAuth() {
  const { session, profile, isRecovering } = useAuth()

  // Coming from a "reset password" email: choose the new password first.
  if (isRecovering) return <Navigate to="/reset-password" replace />

  // Still checking: show nothing instead of flashing the login screen.
  if (session === undefined || (session && profile === undefined)) return null

  if (!session) return <Navigate to="/login" replace />
  if (!profile) return <Navigate to="/username" replace />

  return <Outlet />
}