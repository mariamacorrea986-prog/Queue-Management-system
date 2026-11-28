import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as driverApi from '../../api/driver'
import useAuth from '../../context/useAuth'
import { formatClock } from '../../utils/time'
import { parseApiError } from '../../utils/errors'
import Alert from '../../components/Alert'
import Spinner from '../../components/Spinner'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import TabIcon from '../../components/TabIcon'

export default function DriverTrips() {
  const { serverNow } = useAuth()

  // The day shown. It starts as today on the server's calendar and the driver can change it.
  const [date, setDate] = useState(() => new Date(serverNow()).toISOString().slice(0, 10))
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadTrips() {
      setLoading(true)

      try {
        const data = await driverApi.listTrips(date)

        if (!cancelled) {
          setTrips(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err).message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadTrips()

    return () => {
      cancelled = true
    }
  }, [date])

  const active = trips.filter((t) => t.status !== 'cancelled')
  const seatsTaken = active.reduce((sum, t) => sum + t.seats_taken, 0)
  const seatsTotal = active.reduce((sum, t) => sum + (t.bus?.capacity || 0), 0)
  const next = active
    .filter((t) => t.status === 'scheduled' || t.status === 'boarding')
    .sort((a, b) => new Date(a.departs_at) - new Date(b.departs_at))[0]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">My trips</h1>
          <p className="mt-1 text-slate-600">Open a trip to call students and mark who boarded.</p>
        </div>
        <label className="text-sm font-medium text-slate-700">
          Day
          <input
            type="date"
            value={date}
            onChange={(event) => event.target.value && setDate(event.target.value)}
            className="ml-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base"
          />
        </label>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard tone="blue" label="Trips" value={active.length} icon={<TabIcon name="buses" className="h-7 w-7" />} />
        <StatCard
          tone="amber"
          label="Next departure"
          value={next ? formatClock(next.departs_at) : 'None'}
          note={next ? next.route?.name : undefined}
          icon={<TabIcon name="trips" className="h-7 w-7" />}
        />
        <StatCard tone="green" label="Seats taken" value={`${seatsTaken} / ${seatsTotal}`} icon={<TabIcon name="users" className="h-7 w-7" />} />
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      )}

      {!loading && !error && trips.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-blue-300 bg-white/60 px-6 py-12 text-center">
          <p className="font-display text-xl font-bold">No trips on this day</p>
          <p className="mt-1 text-slate-600">Trips are scheduled by the operators. Pick another day, or ask an operator.</p>
        </div>
      )}

      <ul className="space-y-3">
        {trips.map((trip) => {
          const capacity = trip.bus?.capacity || 0
          const percent = capacity ? Math.min(100, Math.round((trip.seats_taken / capacity) * 100)) : 0

          return (
            <li key={trip.id}>
              <Link
                to={`/driver/trips/${trip.id}`}
                className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                <p className="w-40 whitespace-nowrap font-display text-3xl font-bold tabular-nums">{formatClock(trip.departs_at)}</p>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{trip.route?.name}</p>
                  <p className="text-sm text-slate-500">Bus {trip.bus?.plate_number}</p>
                </div>
                <div className="w-full sm:w-48">
                  <p className="mb-1 text-sm text-slate-600">
                    {trip.seats_taken} of {capacity} seats taken
                  </p>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-blue-700" style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <StatusBadge status={trip.status} />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}