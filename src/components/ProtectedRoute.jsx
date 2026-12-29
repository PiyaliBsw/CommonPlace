import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Loading } from './Notice'

export function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <Loading label="Checking your session" />
  if (!user) return <Navigate to="/signin" replace state={{ from: location }} />
  return children
}
