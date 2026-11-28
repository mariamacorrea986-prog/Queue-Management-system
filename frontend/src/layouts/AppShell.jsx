import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'
import useOnlineStatus from '../hooks/useOnlineStatus'
import useServerClock from '../hooks/useServerClock'
import { ROLE_LABELS } from '../utils/roles'
import Stripe from '../components/Stripe'
import TabIcon from '../components/TabIcon'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

// The date card in the top bar. It uses the server's clock (not the phone's), so everyone sees the same time.
function DateCard() {
  const now = useServerClock()
  const date = new Date(now)

  return (
    <div className="hidden items-center gap-3 rounded-xl bg-white px-4 py-2 shadow-sm lg:flex">
      <TabIcon name="trips" className="h-6 w-6 text-blue-700" />
      <div className="text-sm leading-tight">
        <p className="font-semibold">{date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        <p className="text-slate-500">{date.toLocaleDateString([], { weekday: 'long' })}, {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    </div>
  )
}

// The frame every logged-in screen sits in. The four role layouts all use it, each with its own menu (navItems).
// Mobile first. From tablet width up the menu is a dark side bar with icons. On a phone it depends on bottomTabs:
//   bottomTabs = true  (students): a tab bar at the bottom of the screen, easy to reach with a thumb
//   bottomTabs = false (staff):    a Menu button at the top that opens the list
export default function AppShell({ navItems, bottomTabs = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const online = useOnlineStatus()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen md:flex">
      <header className="md:hidden">
        <Stripe />
        <div className="flex items-center justify-between bg-blue-900 px-4 py-3 text-white">
          <span className="font-display text-lg font-bold">UTG Bus Queue</span>
          {bottomTabs ? (
            <button type="button" onClick={handleLogout} className="rounded-lg border border-white/30 px-3 py-1.5 text-sm">
              Log out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              className="rounded-lg border border-white/30 px-3 py-1.5 text-sm"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          )}
        </div>
      </header>

      <aside
        id="main-menu"
        className={`${bottomTabs || !menuOpen ? 'hidden' : 'flex'} flex-col bg-blue-900 text-blue-50 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0`}
      >
        <div className="hidden md:block">
          <Stripe />
          <div className="flex items-center gap-3 px-5 pb-2 pt-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
              <TabIcon name="buses" className="h-6 w-6" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-bold text-white">UTG Bus Queue</p>
              <p className="text-xs text-blue-200">Queue management</p>
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-1 px-3 py-4 md:flex-1 md:overflow-y-auto" aria-label="Main menu">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
                  isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'text-blue-100 hover:bg-white/10'
                }`
              }
            >
              <TabIcon name={item.to.split('/').pop()} className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white" aria-hidden="true">
              {initials(user.name)}
            </span>
            <div className="min-w-0 text-sm leading-tight">
              <p className="truncate font-semibold text-white">{user.name}</p>
              <p className="truncate text-blue-200">
                {ROLE_LABELS[user.role]}
                {user.student_id ? ` · ${user.student_id}` : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="mt-3 w-full rounded-xl border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">
            Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden items-center justify-between px-10 pt-6 md:flex">
          <p className="text-slate-600">
            Hello, <span className="font-semibold text-ink">{user.name.split(' ')[0]}</span>
          </p>
          <DateCard />
        </div>

        {!online && (
          <div role="alert" className="bg-flag px-4 py-2 text-center text-sm font-medium text-white">
            You are offline. What you see may be out of date, and nothing you do will be sent until you are back online.
          </div>
        )}
        <main className={`flex-1 px-4 py-6 md:px-10 md:py-6 ${bottomTabs ? 'pb-28 md:pb-6' : ''}`}>
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>

      {bottomTabs && (
        <nav aria-label="Main menu" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white md:hidden">
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-0.5 px-1 pb-3 pt-2 text-xs font-medium ${isActive ? 'text-blue-800' : 'text-slate-500'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-blue-100' : ''}`}>
                        <TabIcon name={item.to.split('/').pop()} />
                      </span>
                      {item.short || item.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
