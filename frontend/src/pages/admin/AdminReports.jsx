import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'

function localDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDefaultDates() {
  const today = new Date()
  const from = new Date(today)
  from.setDate(today.getDate() - 6)

  return {
    from: localDate(from),
    to: localDate(today),
  }
}

function getError(error) {
  const errors = error.response?.data?.errors

  if (errors) {
    return Object.values(errors).flat().join(' ')
  }

  return error.response?.data?.message || 'Unable to load reports.'
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

function StatCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
    </div>
  )
}

function formatMinutes(value) {
  return value === null || value === undefined
    ? 'No data'
    : `${Number(value).toFixed(1)} min`
}

function formatStatus(status) {
  return status.replaceAll('_', ' ')
}

export default function AdminReports() {
  const initialDates = getDefaultDates()

  const [from, setFrom] = useState(initialDates.from)
  const [to, setTo] = useState(initialDates.to)
  const [routeId, setRouteId] = useState('')

  const [routes, setRoutes] = useState([])
  const [summary, setSummary] = useState(null)
  const [hourly, setHourly] = useState([])
  const [routeReports, setRouteReports] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  // Load available routes for the filter.
  useEffect(() => {
    let cancelled = false

    async function loadRoutes() {
      try {
        const response = await client.get('/routes')

        if (!cancelled) {
          setRoutes(response.data?.data ?? [])
        }
      } catch {
        if (!cancelled) {
          setRoutes([])
        }
      }
    }

    loadRoutes()

    return () => {
      cancelled = true
    }
  }, [])

  // Load all three report sections using the same filters.
  useEffect(() => {
    let cancelled = false

    async function loadReports() {
      setLoading(true)
      setError('')

      const params = { from, to }

      if (routeId) {
        params.route_id = routeId
      }

      try {
        const [summaryResponse, hourlyResponse, routesResponse] =
          await Promise.all([
            client.get('/reports/summary', { params }),
            client.get('/reports/hourly', { params }),
            client.get('/reports/routes', { params }),
          ])

        if (!cancelled) {
          setSummary(summaryResponse.data?.data ?? null)
          setHourly(hourlyResponse.data?.data?.hours ?? [])
          setRouteReports(routesResponse.data?.data?.routes ?? [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(getError(err))
          setSummary(null)
          setHourly([])
          setRouteReports([])
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadReports()

    return () => {
      cancelled = true
    }
  }, [from, to, routeId, refresh])

  function applyDefaultDates() {
    const dates = getDefaultDates()
    setFrom(dates.from)
    setTo(dates.to)
    setRouteId('')
    setRefresh((value) => value + 1)
  }

  const statuses = summary?.by_status ?? {}

  const statusColors = {
    provisional: 'bg-amber-500',
    confirmed: 'bg-blue-500',
    called: 'bg-purple-500',
    boarded: 'bg-green-500',
    expired: 'bg-slate-500',
    cancelled: 'bg-red-500',
  }

  const hourlyMaximum = Math.max(
    1,
    ...hourly.map((item) => Number(item.bookings || 0)),
  )

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          Admin portal
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Reports & Analytics
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Monitor booking activity, waiting times, and route performance.
        </p>
      </div>

      {/* Filters */}
      <Panel title="Report filters">
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="report-from"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              From date
            </label>

            <input
              id="report-from"
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div>
            <label
              htmlFor="report-to"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              To date
            </label>

            <input
              id="report-to"
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div>
            <label
              htmlFor="report-route"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Route
            </label>

            <select
              id="report-route"
              value={routeId}
              onChange={(event) => setRouteId(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
            >
              <option value="">All routes</option>

              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.name}
                  {!route.is_active ? ' (Inactive)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="secondary"
              onClick={applyDefaultDates}
              className="w-full"
            >
              Reset filters
            </Button>
          </div>
        </form>

        <p className="mt-3 text-xs text-slate-500">
          Reports can cover a maximum date range of one year.
          Changing a filter automatically refreshes the reports.
        </p>
      </Panel>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p className="font-semibold">Unable to load reports</p>
          <p className="mt-1">{error}</p>

          <button
            type="button"
            onClick={() => setRefresh((value) => value + 1)}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <Panel>
          <div className="py-12 text-center text-slate-500">
            Loading report data...
          </div>
        </Panel>
      ) : summary ? (
        <>
          {/* Summary cards */}
          <div>
            <h2 className="mb-3 text-lg font-semibold text-slate-800">
              Booking overview
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Bookings issued"
                value={summary.bookings_issued ?? 0}
                description="All bookings in the selected period"
              />

              <StatCard
                label="Priority bookings"
                value={summary.priority_bookings ?? 0}
                description="Bookings in the priority lane"
              />

              <StatCard
                label="Manual check-ins"
                value={summary.manual_checkins ?? 0}
                description="Check-ins recorded by staff"
              />

              <StatCard
                label="Average waiting time"
                value={formatMinutes(summary.average_wait_minutes)}
                description="Arrival to boarding"
              />

              <StatCard
                label="Boarded"
                value={summary.calls?.boarded ?? 0}
                description="Students marked as boarded"
              />

              <StatCard
                label="Skipped"
                value={summary.calls?.skipped ?? 0}
                description="Calls marked as skipped"
              />

              <StatCard
                label="Pending calls"
                value={summary.calls?.pending ?? 0}
                description="Calls without a final outcome"
              />

              <StatCard
                label="No-show rate"
                value={
                  summary.no_show_rate_percent === null
                    ? 'No data'
                    : `${summary.no_show_rate_percent}%`
                }
                description="Skipped calls among decided calls"
              />
            </div>
          </div>

          {/* Status breakdown */}
          <Panel title="Bookings by status">
            <div className="space-y-4">
              {Object.entries(statuses).map(([status, count]) => {
                const percentage =
                  summary.bookings_issued > 0
                    ? (count / summary.bookings_issued) * 100
                    : 0

                return (
                  <div key={status}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium capitalize text-slate-700">
                        {formatStatus(status)}
                      </span>

                      <span className="text-slate-600">
                        {count} ({percentage.toFixed(1)}%)
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          statusColors[status] || 'bg-blue-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>

          {/* Hourly activity */}
          <Panel title="Hourly booking activity">
            <p className="mb-5 text-sm text-slate-500">
              Number of bookings recorded during each hour of the day.
            </p>

            {hourly.length === 0 ? (
              <p className="py-8 text-center text-slate-500">
                No hourly data available.
              </p>
            ) : (
              <div className="space-y-3">
                {hourly.map((item) => {
                  const percentage =
                    (Number(item.bookings) / hourlyMaximum) * 100

                  return (
                    <div
                      key={item.hour}
                      className="grid grid-cols-[55px_1fr_35px] items-center gap-3"
                    >
                      <span className="text-xs font-medium text-slate-500">
                        {item.label}
                      </span>

                      <div className="h-5 overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-blue-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <span className="text-right text-xs font-semibold text-slate-700">
                        {item.bookings}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>

          {/* Route performance */}
          <Panel title="Route performance">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">Route</th>
                    <th className="px-3 py-3">Bookings</th>
                    <th className="px-3 py-3">Boarded</th>
                    <th className="px-3 py-3">Average waiting time</th>
                  </tr>
                </thead>

                <tbody>
                  {routeReports.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        className="px-3 py-10 text-center text-slate-500"
                      >
                        No route performance data available.
                      </td>
                    </tr>
                  ) : (
                    routeReports.map((route) => (
                      <tr
                        key={route.route_id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-4 font-semibold text-slate-900">
                          {route.name}
                        </td>

                        <td className="px-3 py-4">
                          {route.bookings}
                        </td>

                        <td className="px-3 py-4 text-green-700">
                          {route.boarded}
                        </td>

                        <td className="px-3 py-4">
                          {formatMinutes(route.average_wait_minutes)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : !error ? (
        <Panel>
          <div className="py-10 text-center text-slate-500">
            No report data is available.
          </div>
        </Panel>
      ) : null}

    </div>
  )
}
