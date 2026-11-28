import { Navigate, Outlet } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { homePath } from '../utils/roles'
import Spinner from './Spinner'

// The opposite of ProtectedRoute: login and register are only for people who are NOT logged in.
export default function GuestRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (user) {
    return <Navigate to={homePath(user.role)} replace />
  }

  return <Outlet />
}
