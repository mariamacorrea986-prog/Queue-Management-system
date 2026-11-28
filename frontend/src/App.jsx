import { Navigate, Route, Routes } from 'react-router-dom'
import useAuth from './context/useAuth'
import { homePath } from './utils/roles'
import Spinner from './components/Spinner'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import AuthLayout from './layouts/AuthLayout'
import StudentLayout from './layouts/StudentLayout'
import DriverLayout from './layouts/DriverLayout'
import OperatorLayout from './layouts/OperatorLayout'
import AdminLayout from './layouts/AdminLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import CheckIn from './pages/student/CheckIn'
import MyBooking from './pages/student/MyBooking'
import Help from './pages/student/Help'
import PriorityRequest from './pages/student/PriorityRequest'
import NotFound from './pages/NotFound'
import DriverTrips from './pages/driver/DriverTrips'
import TripManifest from './pages/driver/TripManifest'
import AdminUsers from './pages/admin/AdminUsers'
import AdminSettings from './pages/admin/AdminSettings'
import AdminPriority from './pages/admin/AdminPriority'
import AdminReports from './pages/admin/AdminReports'
import AdminAuditLog from './pages/admin/AdminAuditLog'
import {
  OperatorTrips,
  OperatorStations,
  OperatorRoutes,
  OperatorBuses,
  OperatorManualCheckIn,
  OperatorBookings,
  OperatorPriority,
} from './pages/operator/OperatorPages'

function RoleRedirect() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  return <Navigate to={user ? homePath(user.role) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RoleRedirect />} />

      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['student']} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="check-in" replace />} />
          <Route path="check-in" element={<CheckIn />} />
          <Route path="booking" element={<MyBooking />} />
          <Route path="priority" element={<PriorityRequest />} />
          <Route path="help" element={<Help />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['driver']} />}>
  <Route path="/driver" element={<DriverLayout />}>
    <Route index element={<Navigate to="trips" replace />} />
    <Route path="trips" element={<DriverTrips />} />
    <Route path="trips/:tripId" element={<TripManifest />} />
  </Route>
</Route>

      <Route element={<ProtectedRoute roles={['operator']} />}>
        <Route path="/operator" element={<OperatorLayout />}>
          <Route index element={<Navigate to="trips" replace />} />
          <Route path="trips" element={<OperatorTrips />} />
          <Route path="stations" element={<OperatorStations />} />
          <Route path="routes" element={<OperatorRoutes />} />
          <Route path="buses" element={<OperatorBuses />} />
          <Route path="manual-checkin" element={<OperatorManualCheckIn />} />
          <Route path="bookings" element={<OperatorBookings />} />
          <Route path="priority" element={<OperatorPriority />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="users" replace />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="priority" element={<AdminPriority />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="audit-log" element={<AdminAuditLog />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
