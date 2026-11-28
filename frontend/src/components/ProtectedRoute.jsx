import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { homePath } from '../utils/roles'
import Spinner from './Spinner'

// Wraps a group of routes. Usage in App.jsx:  <Route element={<ProtectedRoute roles={['driver']} />}> ...routes... </Route>
//   not logged in  -> the login page (remembering where they wanted to go)
//   wrong role     -> their own home screen
// This only improves the experience: the real protection is the server's role middleware (403).
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePath(user.role)} replace />
  }

  return <Outlet />
}
