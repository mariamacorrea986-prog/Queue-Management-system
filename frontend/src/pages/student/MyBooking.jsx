import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import Spinner from '../../components/Spinner'
import { parseApiError } from '../../utils/errors'

export default function MyBooking() {
  const [current, setCurrent] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [now, past] = await Promise.all([
        client.get('/bookings/current'),
        client.get('/bookings/mine'),
      ])

      setCurrent(now.data.data)
      setHistory(past.data.data || [])
    } catch (err) {
      setError(parseApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadInitialData() {
      try {
        const [now, past] = await Promise.all([
          client.get('/bookings/current'),
          client.get('/bookings/mine'),
        ])

        if (!cancelled) {
          setCurrent(now.data.data)
          setHistory(past.data.data || [])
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

    loadInitialData()

    return () => {
      cancelled = true
    }
  }, [])

  async function cancel() {
    if (!current || !window.confirm('Cancel this booking? You may need to check in again.')) return

    setWorking(true)
    setError('')
    setMessage('')

    try {
      await client.post(`/bookings/${current.id}/cancel`)
      setMessage('Your booking has been cancelled.')
      await load()
    } catch (err) {
      setError(parseApiError(err).message)
    } finally {
      setWorking(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Student portal</p>
          <h1 className="mt-1 text-2xl font-bold">My booking</h1>
          <p className="mt-1 text-slate-600">
            View your current queue position and previous bookings.
          </p>
        </div>

        <Button variant="secondary" onClick={load}>
          Refresh
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Current booking</h2>

        {current ? (
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{current.route?.name}</p>
                <p className="text-sm text-slate-500">
                  {current.route?.origin?.name} → {current.route?.destination?.name}
                </p>
              </div>

              <StatusBadge status={current.status} />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Queue</p>
                <p className="text-2xl font-bold text-blue-800">
                  {current.queue_label || current.provisional_position || 'Pending'}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Lane</p>
                <p className="font-semibold capitalize">{current.lane}</p>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Arrival</p>
                <p className="font-semibold">
                  {new Date(current.arrived_at).toLocaleString()}
                </p>
              </div>
            </div>

            {['provisional', 'confirmed'].includes(current.status) && (
              <Button
                variant="danger"
                className="mt-4"
                loading={working}
                onClick={cancel}
              >
                Cancel booking
              </Button>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            You do not have an active booking. Visit Check in when you are at your departure station.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Booking history</h2>

        {history.length ? (
          <div className="mt-4 space-y-3">
            {history.map(item => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
              >
                <div>
                  <p className="font-medium">{item.route?.name || 'Route'}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(item.arrived_at).toLocaleString()} ·
                    {item.queue_label ? ` Queue ${item.queue_label}` : ' No queue number'}
                  </p>
                </div>

                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No previous bookings found.
          </p>
        )}
      </section>
    </div>
  )
}