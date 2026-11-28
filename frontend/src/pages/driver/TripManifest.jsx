import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as driverApi from '../../api/driver'
import useServerClock from '../../hooks/useServerClock'
import { formatClock, formatCountdown } from '../../utils/time'
import { parseApiError } from '../../utils/errors'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Spinner from '../../components/Spinner'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import TabIcon from '../../components/TabIcon'

const POLL_MS = 5000 // the waiting list changes as students check in and confirm, so the screen refreshes itself

function PriorityPill() {
  return <span className="rounded-full bg-taxi px-2 py-0.5 text-xs font-semibold text-ink">Priority</span>
}

// The queue number in a tile. Large, because the driver reads it from arm's length.
function QueueTile({ label, dim = false }) {
  return (
    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl font-display text-2xl font-bold ${dim ? 'bg-slate-200 text-slate-500' : 'bg-blue-900 text-taxi'}`}>
      {label}
    </span>
  )
}

export default function TripManifest() {
  const { tripId } = useParams()
  const now = useServerClock()
  const [manifest, setManifest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('') // the screen cannot load at all
  const [refreshError, setRefreshError] = useState('') // a refresh failed but older data is still shown
  const [notice, setNotice] = useState(null) // { variant, text } result of the last action
  const [count, setCount] = useState('')
  const [calling, setCalling] = useState(false)
  const [busyCall, setBusyCall] = useState(null) // call id whose Board or Skip is in progress

  const refresh = useCallback(async () => {
    try {
      setManifest(await driverApi.getManifest(tripId))
      setError('')
      setRefreshError('')
    } catch (err) {
      const { status, message } = parseApiError(err)

      // 403 and 404 mean this is not the driver's trip: there is nothing to keep showing.
      if (status === 403 || status === 404) {
        setError(message)
      } else {
        setRefreshError(message)
      }
    } finally {
      setLoading(false)
    }
  }, [tripId])

  useEffect(() => {
    let cancelled = false

    async function loadManifest() {
      try {
        const data = await driverApi.getManifest(tripId)

        if (!cancelled) {
          setManifest(data)
          setError('')
          setRefreshError('')
        }
      } catch (err) {
        if (!cancelled) {
          const { status, message } = parseApiError(err)

          // 403 and 404 mean this is not the driver's trip.
          if (status === 403 || status === 404) {
            setError(message)
          } else {
            setRefreshError(message)
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadManifest()

    const timer = setInterval(() => {
      if (!document.hidden) {
        loadManifest()
      }
    }, POLL_MS)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [tripId])

  async function callNext() {
    const number = Number(count)

    if (count !== '' && (!Number.isInteger(number) || number < 1)) {
      setNotice({
        variant: 'error',
        text: 'Enter a whole number of students, or leave the box empty to fill every free seat.',
      })
      return
    }

    setCalling(true)
    setNotice(null)

    try {
      const result = await driverApi.callNext(tripId, count === '' ? undefined : number)
      const called = result.meta?.called_count ?? result.data.length

      setNotice(
        called > 0
          ? {
              variant: 'success',
              text: `Called ${called} ${called === 1 ? 'student' : 'students'}. Their phones show the call now.`,
            }
          : {
              variant: 'info',
              text: 'Nobody is waiting right now.',
            },
      )

      setCount('')
    } catch (err) {
      setNotice({ variant: 'error', text: parseApiError(err).message })
    } finally {
      setCalling(false)
      refresh()
    }
  }

  async function decide(call, action) {
    setBusyCall(call.call_id)
    setNotice(null)

    try {
      if (action === 'board') {
        await driverApi.boardStudent(call.call_id)
        setNotice({ variant: 'success', text: `${call.student.name} boarded.` })
      } else {
        const result = await driverApi.skipStudent(call.call_id)

        setNotice({
          variant: 'info',
          text:
            result.booking_status === 'expired'
              ? `${call.student.name} was skipped too many times and is removed from the queue.`
              : `${call.student.name} was skipped. They keep their number for the next bus.`,
        })
      }
    } catch (err) {
      setNotice({ variant: 'error', text: parseApiError(err).message })
    } finally {
      setBusyCall(null)
      refresh()
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error || !manifest) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error || 'This trip could not be loaded.'}</Alert>
        <Link to="/driver/trips" className="font-medium text-blue-700 underline">
          Back to my trips
        </Link>
      </div>
    )
  }

  const { trip, seats, called, waiting } = manifest
  const open = trip.status === 'scheduled' || trip.status === 'boarding'

  // Calls still waiting for an answer come first, then the finished ones.
  const orderedCalls = [...called].sort(
    (a, b) =>
      (a.outcome === 'pending' ? 0 : 1) -
        (b.outcome === 'pending' ? 0 : 1) ||
      new Date(a.called_at) - new Date(b.called_at),
  )

  const waitingPriority = waiting.filter((w) => w.is_priority).length

  return (
    <div className="space-y-6">
      <div>
        <Link to="/driver/trips" className="text-sm font-medium text-blue-700 underline">
          Back to my trips
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold">{trip.route?.name}</h1>
          <StatusBadge status={trip.status} />
        </div>

        <p className="mt-1 text-slate-600">
          Leaves at {formatClock(trip.departs_at)}. Bus {trip.bus?.plate_number}.
        </p>
      </div>

      {refreshError && (
        <Alert variant="warning">
          Could not refresh: {refreshError} Showing the last information we have.
        </Alert>
      )}

      {notice && (
        <Alert variant={notice.variant} onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          tone="blue"
          label="Seats taken"
          value={`${seats.taken} / ${seats.capacity}`}
          note={`${seats.priority_seats} kept for priority`}
          icon={<TabIcon name="buses" className="h-7 w-7" />}
        />

        <StatCard
          tone="green"
          label="Free seats"
          value={seats.available}
          icon={<TabIcon name="users" className="h-7 w-7" />}
        />

        <StatCard
          tone="amber"
          label="Waiting"
          value={waiting.length}
          note={waitingPriority ? `${waitingPriority} in the priority lane` : undefined}
          icon={<TabIcon name="bookings" className="h-7 w-7" />}
        />
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-bold">Call students</h2>

        <p className="mt-1 text-sm text-slate-600">
          Priority students are called first for the priority seats. The rest of the free seats go to the general queue.
        </p>

        {!open && (
          <p className="mt-3 text-sm font-medium text-amber-800">
            This trip is {trip.status}, so no more students can be called.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium text-slate-700">
            How many (optional)
            <input
              type="number"
              min="1"
              inputMode="numeric"
              value={count}
              onChange={(event) => setCount(event.target.value)}
              placeholder={`up to ${seats.available}`}
              className="mt-1 block w-36 rounded-xl border border-slate-300 px-3 py-2.5 text-base"
            />
          </label>

          <Button
            onClick={callNext}
            loading={calling}
            disabled={!open || seats.available === 0}
            size="lg"
          >
            Call next students
          </Button>
        </div>

        {open && seats.available === 0 && (
          <p className="mt-2 text-sm text-slate-600">The bus is full.</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 font-display text-lg font-bold">
            Called ({called.length})
          </h2>

          {called.length === 0 ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-slate-600 shadow-sm">
              No one has been called on this trip yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {orderedCalls.map((call) => {
                const pending = call.outcome === 'pending'
                const msLeft = new Date(call.deadline_at).getTime() - now
                const expired = msLeft <= 0

                return (
                  <li key={call.call_id} className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <QueueTile label={call.queue_label} dim={!pending} />

                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          <span className="truncate">{call.student.name}</span>
                          {call.is_priority && <PriorityPill />}
                        </p>

                        <p className="text-sm text-slate-500">
                          {call.student.student_id}
                        </p>
                      </div>

                      {!pending && <StatusBadge status={call.outcome} />}
                    </div>

                    {pending && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <p className={`mr-auto text-sm ${expired ? 'font-medium text-red-700' : 'text-slate-600'}`}>
                          {expired ? (
                            'Time is up'
                          ) : (
                            <>
                              Time to board:{' '}
                              <strong className="tabular-nums">
                                {formatCountdown(msLeft)}
                              </strong>
                            </>
                          )}
                        </p>

                        <Button
                          size="sm"
                          onClick={() => decide(call, 'board')}
                          loading={busyCall === call.call_id}
                          disabled={busyCall !== null && busyCall !== call.call_id}
                        >
                          Boarded
                        </Button>

                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => decide(call, 'skip')}
                          disabled={!expired || busyCall !== null}
                          title={expired ? undefined : 'You can skip a student after their time is up'}
                        >
                          Skip
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-bold">
            Waiting ({waiting.length})
          </h2>

          {waiting.length === 0 ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-slate-600 shadow-sm">
              No confirmed students are waiting for this route.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm">
              {waiting.map((student) => (
                <li key={student.booking_id} className="flex items-center gap-3 p-4">
                  <QueueTile label={student.queue_label} dim />

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="truncate">{student.student.name}</span>
                      {student.is_priority && <PriorityPill />}
                    </p>

                    <p className="text-sm text-slate-500">
                      {student.student.student_id}
                      {student.skips > 0
                        ? ` · skipped ${student.skips} ${student.skips === 1 ? 'time' : 'times'}`
                        : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="text-center text-xs text-slate-500">
        This screen updates by itself every few seconds.
      </p>
    </div>
  )
}