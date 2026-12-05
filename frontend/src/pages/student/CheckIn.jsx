import { useEffect, useState } from 'react'
import client from '../../api/client'
import useAuth from '../../context/useAuth'
import Button from '../../components/Button'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import Spinner from '../../components/Spinner'
import { parseApiError } from '../../utils/errors'

const LOCATION_TIMEOUT_MS = 60000

export default function CheckIn() {
  const { user, refreshUser, serverNow } = useAuth()

  const [routes, setRoutes] = useState([])
  const [routeId, setRouteId] = useState('')

  const [trips, setTrips] = useState([])
  const [tripId, setTripId] = useState('')
  const [loadingTrips, setLoadingTrips] = useState(false)

  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(Boolean(user?.has_consented))

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [routeResponse, bookingResponse] = await Promise.all([
        client.get('/routes'),
        client.get('/bookings/current'),
      ])

      setRoutes(routeResponse.data.data || [])
      setBooking(bookingResponse.data.data)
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
        const [routeResponse, bookingResponse] = await Promise.all([
          client.get('/routes'),
          client.get('/bookings/current'),
        ])

        if (!cancelled) {
          setRoutes(routeResponse.data.data || [])
          setBooking(bookingResponse.data.data)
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

  // Load scheduled trips whenever the student selects a route.
  useEffect(() => {
    let cancelled = false

    async function loadTrips() {
      setTrips([])
      setTripId('')

      if (!routeId) {
        return
      }

      setLoadingTrips(true)
      setError('')

      try {
        const response = await client.get('/student/trips', {
          params: {
            route_id: Number(routeId),
          },
        })

        if (!cancelled) {
          setTrips(response.data.data || [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err).message)
        }
      } finally {
        if (!cancelled) {
          setLoadingTrips(false)
        }
      }
    }

    loadTrips()

    return () => {
      cancelled = true
    }
  }, [routeId])

  async function acceptConsent() {
    setWorking(true)
    setError('')

    try {
      await client.post('/consent')
      await refreshUser()

      setConsent(true)
      setMessage('Location notice accepted. You can now check in.')
    } catch (err) {
      setError(parseApiError(err).message)
    } finally {
      setWorking(false)
    }
  }

  function getPosition() {
    if (!navigator.geolocation) {
      return Promise.reject(
        new Error('This browser does not support location services.')
      )
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: LOCATION_TIMEOUT_MS,
          maximumAge: 0,
        }
      )
    })
  }

  async function checkIn() {
    if (!routeId || !tripId) {
      setError('Please select both a route and a scheduled trip.')
      return
    }

    setWorking(true)
    setError('')
    setMessage('')

    try {
      const position = await getPosition()

      const payload = {
        route_id: Number(routeId),
        trip_id: Number(tripId),
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy_m: position.coords.accuracy,
        arrived_at: new Date(serverNow()).toISOString(),
        request_id: crypto.randomUUID(),
      }

      const response = await client.post('/bookings', payload)

      setBooking(response.data.data)

      setMessage(
        'Your check-in was received. Your position is provisional until the confirmation window ends.'
      )
    } catch (err) {
      if (err?.code === 1) {
        setError(
          'Location permission was denied. Allow location access in your browser and try again.'
        )
      } else if (err?.code === 2) {
        setError(
          'Your location could not be determined. Move to an open area and try again.'
        )
      } else if (err?.code === 3) {
        setError(
          'Finding your location took too long. Please try again.'
        )
      } else if (err.response?.status === 422) {
        const apiError = parseApiError(err)
        const selectedRoute = routes.find(
          route => String(route.id) === routeId
        )

        const validationMessage =
          Object.values(apiError.fieldErrors).join(' ') ||
          apiError.message

        const originName = selectedRoute?.origin?.name

        setError(
          originName && apiError.fieldErrors.location
            ? `${validationMessage} This route checks in at ${originName}. If you added a different station, an operator must update this route's origin to that station.`
            : validationMessage
        )
      } else {
        setError(
          err.message && !err.response
            ? err.message
            : parseApiError(err).message
        )
      }
    } finally {
      setWorking(false)
    }
  }

  const selectedRoute = routes.find(
    route => String(route.id) === routeId
  )

  const selectedTrip = trips.find(
    trip => String(trip.id) === tripId
  )

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          Student portal
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Bus check-in
        </h1>

        <p className="mt-1 text-slate-600">
          Check in only when you are physically at the route's departure station.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}

      {booking ? (
        <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">
                Your active booking
              </p>

              <h2 className="text-xl font-bold">
                {booking.route?.name || 'Bus route'}
              </h2>
            </div>

            <StatusBadge status={booking.status} />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Queue number
              </p>

              <p className="mt-1 text-3xl font-bold text-blue-800">
                {booking.queue_label || booking.provisional_position || '—'}
              </p>

              <p className="text-xs text-slate-500">
                {booking.queue_label
                  ? 'Confirmed number'
                  : 'Provisional position'}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Lane
              </p>

              <p className="mt-1 text-lg font-semibold capitalize">
                {booking.lane || 'General'}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Checked in at
              </p>

              <p className="mt-1 font-semibold">
                {new Date(booking.arrived_at).toLocaleTimeString()}
              </p>
            </div>
          </div>

          {booking.confirms_at && (
            <p className="mt-4 text-sm text-slate-600">
              Expected confirmation:{' '}
              {new Date(booking.confirms_at).toLocaleTimeString()}
            </p>
          )}

          <p className="mt-4 text-sm text-slate-600">
            Keep this page available and watch for updates to your booking status.
          </p>

          <Button
            variant="secondary"
            className="mt-4"
            onClick={load}
          >
            Refresh status
          </Button>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {!consent && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <h2 className="font-semibold text-amber-900">
                Location notice
              </h2>

              <p className="mt-1 text-sm text-amber-900">
                The system uses your location at check-in to confirm that you are near the route's departure station. Your location is used for queue verification.
              </p>

              <Button
                className="mt-3"
                loading={working}
                onClick={acceptConsent}
              >
                I understand and accept
              </Button>
            </div>
          )}

          <h2 className="text-lg font-semibold">
            Ready to check in?
          </h2>

          {/* Route selection */}
          <label
            className="mt-4 block text-sm font-medium text-slate-700"
            htmlFor="route"
          >
            Select your route
          </label>

          <select
            id="route"
            value={routeId}
            onChange={e => setRouteId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
            disabled={!routes.length || working}
          >
            <option value="">Choose a route</option>

            {routes.map(route => (
              <option key={route.id} value={route.id}>
                {route.name} — departs {route.origin?.name || 'unknown station'} to {route.destination?.name || 'unknown station'}
              </option>
            ))}
          </select>

          {selectedRoute && (
            <p className="mt-2 text-sm text-slate-600">
              Check-in location:{' '}
              <strong>
                {selectedRoute.origin?.name || 'Departure station not configured'}
              </strong>.
              {selectedRoute.origin?.name &&
                ' Adding a station does not change this route; ask an operator to update the route if this is not your departure station.'}
            </p>
          )}

          {!routes.length && (
            <p className="mt-3 text-sm text-amber-800">
              No active routes are available. Ask an operator to create or activate a route from your departure station.
            </p>
          )}

          {/* Scheduled trip selection */}
          {routeId && (
            <>
              <label
                className="mt-5 block text-sm font-medium text-slate-700"
                htmlFor="trip"
              >
                Select your scheduled trip
              </label>

              <select
                id="trip"
                value={tripId}
                onChange={e => setTripId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
                disabled={loadingTrips || working || !trips.length}
              >
                <option value="">
                  {loadingTrips
                    ? 'Loading scheduled trips...'
                    : 'Choose a scheduled trip'}
                </option>

                {trips.map(trip => (
                  <option key={trip.id} value={trip.id}>
                    {new Date(trip.departs_at).toLocaleString()}
                    {' — '}
                    {trip.bus?.plate_number || 'Bus'}
                    {' — '}
                    {trip.seats?.available ?? 0} seats available
                  </option>
                ))}
              </select>

              {loadingTrips && (
                <p className="mt-2 text-sm text-slate-500">
                  Loading available trips...
                </p>
              )}

              {!loadingTrips && trips.length === 0 && (
                <p className="mt-2 text-sm text-amber-800">
                  No scheduled trips are currently available for this route today.
                </p>
              )}
            </>
          )}

          {/* Selected trip information */}
          {selectedTrip && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h3 className="font-semibold text-blue-900">
                Selected trip information
              </h3>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">
                    Departure
                  </p>

                  <p className="font-medium text-slate-900">
                    {new Date(selectedTrip.departs_at).toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Bus
                  </p>

                  <p className="font-medium text-slate-900">
                    {selectedTrip.bus?.plate_number || 'Not specified'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Driver
                  </p>

                  <p className="font-medium text-slate-900">
                    {selectedTrip.driver?.name || 'Not assigned'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Available seats
                  </p>

                  <p className="font-semibold text-blue-800">
                    {selectedTrip.seats?.available ?? 0}
                  </p>
                </div>
              </div>

              {selectedTrip.seats?.available <= 0 && (
                <p className="mt-3 text-sm font-medium text-red-700">
                  This trip is fully booked. Please select another trip.
                </p>
              )}
            </div>
          )}

          <p className="mt-3 text-sm text-slate-500">
            Your browser will ask for location permission. The server checks that you are within the departure station's allowed radius.
          </p>

          <Button
            className="mt-5"
            fullWidth
            loading={working}
            disabled={
              !consent ||
              !routeId ||
              !tripId ||
              !selectedTrip ||
              loadingTrips ||
              selectedTrip?.seats?.available <= 0
            }
            onClick={checkIn}
          >
            Find my location and check in
          </Button>
        </section>
      )}
    </div>
  )
}