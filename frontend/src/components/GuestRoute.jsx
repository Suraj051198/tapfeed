import { Navigate, Outlet } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

/** For /login and /signup: a logged-in user is sent straight to the feed. */
export default function GuestRoute() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
