export const ROLE_LABELS = {
  student: 'Student',
  driver: 'Driver',
  operator: 'Operator',
  admin: 'Admin',
}

export const NAV_ITEMS = {
  student: [
    { to: '/student/check-in', label: 'Check in' },
    { to: '/student/booking', label: 'My booking' },
    { to: '/student/priority', label: 'Priority request', short: 'Priority' },
    { to: '/student/help', label: 'How it works', short: 'Help' },
  ],

  driver: [
    { to: '/driver/trips', label: 'My trips' },
  ],

  operator: [
    { to: '/operator/trips', label: 'Trips' },
    { to: '/operator/stations', label: 'Stations' },
    { to: '/operator/routes', label: 'Routes' },
    { to: '/operator/buses', label: 'Buses' },
    { to: '/operator/manual-checkin', label: 'Manual check-in' },
    { to: '/operator/bookings', label: 'Bookings' },
    { to: '/operator/priority', label: 'Priority review' },
  ],

  admin: [
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/priority', label: 'Priority Requests' },
    { to: '/admin/settings', label: 'Settings' },
    { to: '/admin/reports', label: 'Reports' },
    { to: '/admin/audit-log', label: 'Audit log' },
  ],
}

export function homePath(role) {
  return NAV_ITEMS[role]?.[0]?.to ?? '/login'
}