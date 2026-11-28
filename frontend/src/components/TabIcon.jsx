// Small line icons for the menus (phone tab bar and desktop side bar). They only decorate: the text label next to them carries the meaning.
const PATHS = {
  'check-in': (
    <>
      <path d="M12 21s-6-5.2-6-10a6 6 0 1112 0c0 4.8-6 10-6 10z" />
      <circle cx="12" cy="11" r="2" />
    </>
  ),
  booking: <path d="M3 9V7a1 1 0 011-1h16a1 1 0 011 1v2a2 2 0 000 4v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2a2 2 0 000-4z" />,
  priority: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  trips: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  stations: <path d="M5 21V4h11l-2 4 2 4H5" />,
  routes: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M8 6h7a3 3 0 010 6H9a3 3 0 000 6h7" />
    </>
  ),
  buses: (
    <>
      <path d="M5 16V6a2 2 0 012-2h10a2 2 0 012 2v10M5 16h14M5 16v2M19 16v2M5 11h14" />
      <circle cx="8.5" cy="14" r="0.6" />
      <circle cx="15.5" cy="14" r="0.6" />
    </>
  ),
  'manual-checkin': <path d="M4 20l4-1 11-11-3-3L5 16z" />,
  bookings: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0112 0" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14a5 5 0 014 5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  reports: <path d="M5 20V10M12 20V4M19 20v-7" />,
  'audit-log': <path d="M9 4h6v3H9zM7 5H6a1 1 0 00-1 1v14a1 1 0 001 1h12a1 1 0 001-1V6a1 1 0 00-1-1h-1M9 12h6M9 16h4" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 3.5" />
      <circle cx="12" cy="17" r="0.6" />
    </>
  ),
}

export default function TabIcon({ name, className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name] || null}
    </svg>
  )
}
