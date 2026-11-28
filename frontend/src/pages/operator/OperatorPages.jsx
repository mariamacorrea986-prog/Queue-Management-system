import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'
import Input from '../../components/Input'
import StationMap from '../../components/StationMap'

const MAX_STATION_LOCATION_ACCURACY_METERS = 100

function getRows(response) {
  const result = response.data?.data ?? response.data
  return Array.isArray(result) ? result : result?.data ?? []
}

function getItem(response) {
  return response.data?.data ?? response.data
}

function errorMessage(error) {
  const errors = error.response?.data?.errors
  if (errors) return Object.values(errors).flat().join(' ')
  return error.response?.data?.message || 'Something went wrong. Please try again.'
}

function Page({ title, description, children }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Operator portal</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {title && <h2 className="mb-4 text-lg font-semibold text-slate-800">{title}</h2>}
      {children}
    </section>
  )
}

function Message({ children, type = 'error' }) {
  if (!children) return null
  return (
    <div role="alert" className={`rounded-xl p-3 text-sm ${
      type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
    }`}>
      {children}
    </div>
  )
}

function Table({ columns, rows, empty = 'No records found.' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {columns.map((column) => <th key={column.label} className="px-3 py-3">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-slate-500">{empty}</td></tr>
          ) : rows.map((row, index) => (
            <tr key={row.id ?? index} className="border-b border-slate-100 last:border-0">
              {columns.map((column) => (
                <td key={column.label} className="px-3 py-3 align-middle">
                  {column.render ? column.render(row) : (row[column.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TextField({ label, name, defaultValue = '', type = 'text', required = false, ...props }) {
  return (
    <Input
      label={label}
      name={name}
      type={type}
      defaultValue={defaultValue}
      required={required}
      {...props}
    />
  )
}

function SelectField({ label, name, options, defaultValue = '', required = false, value, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <select
        name={name}
        {...(value !== undefined ? { value } : { defaultValue })}
        onChange={onChange}
        required={required}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base"
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  )
}

function useRecords(url) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function reload() {
    setLoading(true)
    setError('')

    try {
      const response = await client.get(url)
      setRecords(getRows(response))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadRecords() {
      try {
        const response = await client.get(url)

        if (!cancelled) {
          setRecords(getRows(response))
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadRecords()

    return () => {
      cancelled = true
    }
  }, [url])

  return { records, loading, error, reload }
}

function useFormMessage() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function clearMessages() {
    setError('')
    setSuccess('')
  }

  return { error, setError, success, setSuccess, clearMessages }
}

function Status({ value }) {
  const good = ['active', 'confirmed', 'approved', 'boarded', 'completed']
  const bad = ['cancelled', 'rejected', 'expired', 'maintenance']
  const colour = good.includes(String(value).toLowerCase())
    ? 'bg-green-100 text-green-800'
    : bad.includes(String(value).toLowerCase())
      ? 'bg-red-100 text-red-800'
      : 'bg-amber-100 text-amber-800'

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colour}`}>
      {value || 'Unknown'}
    </span>
  )
}

function dateTimeValue(value) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16)
}

function StationOptions({ stations }) {
  return stations.map((station) => ({
    value: station.id,
    label: `${station.name}${station.is_active ? '' : ' (inactive)'}`,
  }))
}

/* ------------------------------ TRIPS ------------------------------ */

export function OperatorTrips() {
  const { records: trips, loading, error, reload } = useRecords('/trips')
  const { records: routes } = useRecords('/routes')
  const { records: buses } = useRecords('/buses')
  const [editing, setEditing] = useState(null)
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')

  async function save(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    setFormError('')
    setSuccess('')
    const form = new FormData(event.currentTarget)
    const payload = {
      route_id: Number(form.get('route_id')),
      bus_id: Number(form.get('bus_id')),
      driver_id: Number(form.get('driver_id')),
      departs_at: form.get('departs_at'),
    }

    try {
      if (editing) {
        await client.put(`/trips/${editing.id}`, payload)
        setSuccess('Trip updated successfully.')
      } else {
        await client.post('/trips', payload)
        setSuccess('Trip created successfully.')
      }
      setEditing(null)
      formElement.reset()
      reload()
    } catch (err) {
      setFormError(errorMessage(err))
    }
  }

  async function cancelTrip(trip) {
    if (!window.confirm('Are you sure you want to cancel this trip?')) return
    try {
      await client.patch(`/trips/${trip.id}/cancel`)
      setSuccess('Trip cancelled.')
      reload()
    } catch (err) {
      setFormError(errorMessage(err))
    }
  }

  return (
    <Page title="Trips" description="Create and manage scheduled bus trips.">
      <Panel title={editing ? 'Edit trip' : 'Schedule a trip'}>
        <form key={editing?.id ?? 'new'} onSubmit={save} className="space-y-4">
          <Message>{formError}</Message>
          <Message type="success">{success}</Message>
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField label="Route" name="route_id" required options={routes.map(r => ({
              value: r.id, label: r.name,
            }))} defaultValue={editing?.route_id ?? ''} />
            <SelectField label="Bus" name="bus_id" required options={buses.map(b => ({
              value: b.id, label: `${b.plate_number} (${b.status})`,
            }))} defaultValue={editing?.bus_id ?? ''} />
            <TextField label="Driver user ID" name="driver_id" type="number" required
              defaultValue={editing?.driver_id ?? ''}
              hint="Enter the driver's numeric user ID." />
            <TextField label="Departure date and time" name="departs_at" type="datetime-local"
              required defaultValue={dateTimeValue(editing?.departs_at)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">{editing ? 'Save changes' : 'Create trip'}</Button>
            {editing && <Button variant="secondary" onClick={() => setEditing(null)}>Stop editing</Button>}
          </div>
        </form>
      </Panel>

      <Panel title="Scheduled trips">
        {loading ? <p className="text-sm text-slate-500">Loading trips…</p> : (
          <>
            <Message>{error}</Message>
            <Table
              rows={trips}
              columns={[
                { label: 'Route', render: r => r.route?.name ?? '—' },
                { label: 'Bus', render: r => r.bus?.plate_number ?? '—' },
                { label: 'Driver', render: r => r.driver?.name ?? `ID ${r.driver_id}` },
                { label: 'Departure', render: r => r.departs_at ? new Date(r.departs_at).toLocaleString() : '—' },
                { label: 'Status', render: r => <Status value={r.status} /> },
                { label: 'Actions', render: r => (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>Edit</Button>
                    {!['cancelled', 'completed'].includes(r.status) &&
                      <Button size="sm" variant="danger" onClick={() => cancelTrip(r)}>Cancel</Button>}
                  </div>
                ) },
              ]}
            />
          </>
        )}
      </Panel>
    </Page>
  )
}

/* ----------------------------- STATIONS ----------------------------- */

export function OperatorStations() {
  const { records, loading, error, reload } = useRecords('/stations')
  const [editing, setEditing] = useState(null)

  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [radius, setRadius] = useState(100)
  const [locating, setLocating] = useState(false)

  const { error: formError, setError, success, setSuccess, clearMessages } = useFormMessage()

  function startEditing(station) {
    setEditing(station)
    setLatitude(String(station.latitude ?? ''))
    setLongitude(String(station.longitude ?? ''))
    setRadius(Number(station.radius_m ?? 100))
    clearMessages()
  }

  function stopEditing() {
    setEditing(null)
    setLatitude('')
    setLongitude('')
    setRadius(100)
    clearMessages()
  }

  function detectLocation() {
    clearMessages()

    if (!navigator.geolocation) {
      setError('This browser does not support device location.')
      return
    }

    setLocating(true)
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          setLocating(false)

          if (coords.accuracy > MAX_STATION_LOCATION_ACCURACY_METERS) {
            setError(`Your browser only returned an approximate location (about ${Math.round(coords.accuracy / 1000)} km accuracy), not GPS. Coordinates were not filled. Enable precise location on a GPS-capable phone and try again.`)
            return
          }

          setLatitude(String(coords.latitude))
          setLongitude(String(coords.longitude))
          setSuccess(`Coordinates detected. GPS accuracy: approximately ${Math.round(coords.accuracy)} m.`)
        },
        (error) => {
          setLocating(false)
          if (error.code === error.PERMISSION_DENIED) {
            setError('Location access was denied. Allow location access in your browser and try again.')
          } else if (error.code === error.TIMEOUT) {
            setError('The device did not return a location in time. Turn on device location and try again.')
          } else {
            setError('The device could not determine your location. Turn on precise location and try again.')
          }
        },
        { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 },
      )
    } catch (error) {
      setLocating(false)
      setError(error.message || 'The browser could not start device location.')
    }
  }

  async function save(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    clearMessages()

    const form = new FormData(formElement)

    const payload = {
      name: form.get('name'),
      latitude: Number(latitude),
      longitude: Number(longitude),
      radius_m: Number(radius),
      is_active: form.get('is_active') === 'true',
    }

    if (!latitude || !longitude) {
      setError('Enter the station latitude and longitude, or detect them from a GPS-enabled device.')
      return
    }

    try {
      if (editing) {
        await client.put(`/stations/${editing.id}`, payload)
      } else {
        await client.post('/stations', payload)
      }

      setSuccess(editing ? 'Station updated.' : 'Station created.')

      setEditing(null)
      setLatitude('')
      setLongitude('')
      setRadius(100)

      formElement.reset()
      reload()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Page
      title="Stations"
      description="Manage bus stops and their check-in locations."
    >
      <Panel title={editing ? 'Edit station' : 'Add a station'}>
        <form
          key={editing?.id ?? 'new'}
          onSubmit={save}
          className="space-y-5"
        >
          <Message>{formError}</Message>
          <Message type="success">{success}</Message>

          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Station name"
              name="name"
              required
              defaultValue={editing?.name ?? ''}
            />

            <Input
              label="Check-in radius (metres)"
              name="radius_m"
              type="number"
              min="10"
              max="1000"
              required
              value={radius}
              onChange={(event) => setRadius(event.target.value)}
            />

            <Input
              label="Latitude"
              name="latitude"
              type="number"
              step="any"
              required
              value={latitude}
              onChange={(event) => {
                setLatitude(event.target.value)
                clearMessages()
              }}
            />

            <Input
              label="Longitude"
              name="longitude"
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(event) => {
                setLongitude(event.target.value)
                clearMessages()
              }}
            />

            <div className="md:col-span-2">
              <StationMap
                latitude={latitude}
                longitude={longitude}
                radius={radius}
                editable
                onLocationChange={({ latitude: selectedLatitude, longitude: selectedLongitude }) => {
                  setLatitude(String(selectedLatitude))
                  setLongitude(String(selectedLongitude))
                  clearMessages()
                }}
              />
            </div>

            <SelectField
              label="Status"
              name="is_active"
              defaultValue={String(editing?.is_active ?? true)}
              options={[
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
            />
          </div>

          <div className="space-y-2">
            <Button type="button" loading={locating} onClick={detectLocation}>
              Detect my current coordinates
            </Button>
            <p className="text-sm text-slate-600">
              Uses your device GPS to fill latitude and longitude. Approximate network locations are rejected so a station is not saved in the wrong place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              {editing ? 'Save changes' : 'Add station'}
            </Button>

            {editing && (
              <Button
                type="button"
                variant="secondary"
                onClick={stopEditing}
              >
                Stop editing
              </Button>
            )}
          </div>
        </form>
      </Panel>

      <Panel title="All stations">
        {loading ? (
          <p>Loading stations…</p>
        ) : (
          <>
            <Message>{error}</Message>

            <Table
              rows={records}
              columns={[
                { label: 'Name', key: 'name' },
                { label: 'Latitude', key: 'latitude' },
                { label: 'Longitude', key: 'longitude' },
                { label: 'Radius', render: (r) => `${r.radius_m} m` },
                {
                  label: 'Status',
                  render: (r) => (
                    <Status value={r.is_active ? 'Active' : 'Inactive'} />
                  ),
                },
                {
                  label: 'Action',
                  render: (r) => (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => startEditing(r)}
                    >
                      Edit
                    </Button>
                  ),
                },
              ]}
            />
          </>
        )}
      </Panel>
    </Page>
  )
}

/* ------------------------------ ROUTES ------------------------------ */

export function OperatorRoutes() {
  const { records, loading, error, reload } = useRecords('/routes')
  const { records: stations } = useRecords('/stations')
  const [editing, setEditing] = useState(null)
  const { error: formError, setError, success, setSuccess, clearMessages } = useFormMessage()

  async function save(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    clearMessages()
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      origin_station_id: Number(form.get('origin_station_id')),
      destination_station_id: Number(form.get('destination_station_id')),
      is_active: form.get('is_active') === 'true',
    }

    try {
      if (editing) await client.put(`/routes/${editing.id}`, payload)
      else await client.post('/routes', payload)
      setSuccess(editing ? 'Route updated.' : 'Route created.')
      setEditing(null)
      formElement.reset()
      reload()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const stationOptions = StationOptions({ stations })

  return (
    <Page title="Routes" description="Choose the exact departure and destination stations used by student check-in.">
      <Panel title={editing ? 'Edit route' : 'Create a route'}>
        <form key={editing?.id ?? 'new'} onSubmit={save} className="space-y-4">
          <Message>{formError}</Message>
          <Message type="success">{success}</Message>
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Student location is checked against this route's origin station. Adding a station does not change existing routes; edit the route and select the correct origin if students check in at a different station.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Route name" name="name" required defaultValue={editing?.name ?? ''} />
            <SelectField label="Origin station" name="origin_station_id" required options={stationOptions} defaultValue={editing?.origin_station_id ?? ''} />
            <SelectField label="Destination station" name="destination_station_id" required options={stationOptions} defaultValue={editing?.destination_station_id ?? ''} />
            <SelectField label="Status" name="is_active" defaultValue={String(editing?.is_active ?? true)}
              options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]} />
          </div>
          <div className="flex gap-2">
            <Button type="submit">{editing ? 'Save changes' : 'Create route'}</Button>
            {editing && <Button variant="secondary" onClick={() => setEditing(null)}>Stop editing</Button>}
          </div>
        </form>
      </Panel>

      <Panel title="All routes">
        {loading ? <p>Loading routes…</p> : (
          <>
            <Message>{error}</Message>
            <Table rows={records} columns={[
              { label: 'Route', key: 'name' },
              { label: 'Origin', render: r => r.origin?.name ?? '—' },
              { label: 'Destination', render: r => r.destination?.name ?? '—' },
              { label: 'Status', render: r => <Status value={r.is_active ? 'Active' : 'Inactive'} /> },
              { label: 'Action', render: r => <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>Edit</Button> },
            ]} />
          </>
        )}
      </Panel>
    </Page>
  )
}

/* ------------------------------- BUSES ------------------------------- */

export function OperatorBuses() {
  const { records, loading, error, reload } = useRecords('/buses')
  const [editing, setEditing] = useState(null)
  const { error: formError, setError, success, setSuccess, clearMessages } = useFormMessage()

  async function save(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    clearMessages()
    const form = new FormData(event.currentTarget)
    const payload = {
      plate_number: form.get('plate_number'),
      capacity: Number(form.get('capacity')),
      priority_seats: Number(form.get('priority_seats')),
      status: form.get('status'),
    }

    try {
      if (editing) await client.put(`/buses/${editing.id}`, payload)
      else await client.post('/buses', payload)
      setSuccess(editing ? 'Bus updated.' : 'Bus added.')
      setEditing(null)
      formElement.reset()
      reload()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Page title="Buses" description="Manage the buses available for university transport.">
      <Panel title={editing ? 'Edit bus' : 'Add a bus'}>
        <form key={editing?.id ?? 'new'} onSubmit={save} className="space-y-4">
          <Message>{formError}</Message>
          <Message type="success">{success}</Message>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Plate number" name="plate_number" required defaultValue={editing?.plate_number ?? ''} />
            <TextField label="Total capacity" name="capacity" type="number" required defaultValue={editing?.capacity ?? ''} />
            <TextField label="Priority seats" name="priority_seats" type="number" required defaultValue={editing?.priority_seats ?? 0} />
            <SelectField label="Status" name="status" required defaultValue={editing?.status ?? 'active'}
              options={[{ value: 'active', label: 'Active' }, { value: 'maintenance', label: 'Maintenance' }]} />
          </div>
          <div className="flex gap-2">
            <Button type="submit">{editing ? 'Save changes' : 'Add bus'}</Button>
            {editing && <Button variant="secondary" onClick={() => setEditing(null)}>Stop editing</Button>}
          </div>
        </form>
      </Panel>

      <Panel title="Registered buses">
        {loading ? <p>Loading buses…</p> : (
          <>
            <Message>{error}</Message>
            <Table rows={records} columns={[
              { label: 'Plate number', key: 'plate_number' },
              { label: 'Capacity', key: 'capacity' },
              { label: 'Priority seats', key: 'priority_seats' },
              { label: 'Status', render: r => <Status value={r.status} /> },
              { label: 'Action', render: r => <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>Edit</Button> },
            ]} />
          </>
        )}
      </Panel>
    </Page>
  )
}

/* -------------------------- MANUAL CHECK-IN -------------------------- */

export function OperatorManualCheckIn() {
  const { records: routes } = useRecords('/routes')
  const { error, setError, success, setSuccess, clearMessages } = useFormMessage()
  const [result, setResult] = useState(null)

  async function submit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    clearMessages()
    setResult(null)
    const form = new FormData(event.currentTarget)
    const payload = {
      student_id: form.get('student_id').trim(),
      route_id: Number(form.get('route_id')),
      reason: form.get('reason').trim(),
    }

    try {
      const response = await client.post('/bookings/manual', payload)
      setResult(getItem(response))
      setSuccess('Manual check-in completed.')
      formElement.reset()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Page title="Manual check-in" description="Register a student when the normal check-in process cannot be used.">
      <Panel title="Register a student">
        <form onSubmit={submit} className="max-w-2xl space-y-4">
          <Message>{error}</Message>
          <Message type="success">{success}</Message>
          <TextField label="Student ID" name="student_id" required placeholder="Enter the student's university ID" />
          <SelectField label="Route" name="route_id" required options={routes.map(r => ({
            value: r.id, label: r.name,
          }))} />
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Reason for manual check-in</label>
            <textarea name="reason" required minLength="3" maxLength="255" rows="3"
              placeholder="Explain why manual check-in is required"
              className="block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
          </div>
          <Button type="submit">Complete check-in</Button>
        </form>
      </Panel>

      {result && (
        <Panel title="Check-in result">
          <p className="text-sm text-slate-700">Student: <strong>{result.student?.name ?? result.student_id ?? '—'}</strong></p>
          <p className="mt-1 text-sm text-slate-700">Queue number: <strong>{result.queue_label ?? result.queue_number ?? '—'}</strong></p>
          <p className="mt-1 text-sm text-slate-700">Status: <Status value={result.status} /></p>
        </Panel>
      )}
    </Page>
  )
}

/* ------------------------------ BOOKINGS ------------------------------ */

export function OperatorBookings() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ q: '', date: '', status: '', lane: '' })

  async function search(event, filtersToSearch = filters) {
    event?.preventDefault()
    setLoading(true)
    setError('')

    try {
      const params = Object.fromEntries(
        Object.entries(filtersToSearch).filter(([, value]) => value),
      )
      const response = await client.get('/bookings', { params })
      setBookings(getRows(response))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadBookings() {
      try {
        const response = await client.get('/bookings')

        if (!cancelled) {
          setBookings(getRows(response))
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadBookings()

    return () => {
      cancelled = true
    }
  }, [])

  function change(event) {
    setFilters(previous => ({ ...previous, [event.target.name]: event.target.value }))
  }

  function clearFilters() {
    const emptyFilters = { q: '', date: '', status: '', lane: '' }
    setFilters(emptyFilters)
    search(undefined, emptyFilters)
  }

  return (
    <Page title="Bookings" description="Search and monitor student queue bookings.">
      <Panel title="Filter bookings">
        <form onSubmit={search} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <TextField label="Search student" name="q" value={filters.q} onChange={change} placeholder="Name or student ID" />
          <TextField label="Queue date" name="date" type="date" value={filters.date} onChange={change} />
          <SelectField label="Status" name="status" value={filters.status} onChange={change} options={[
            { value: 'provisional', label: 'Provisional' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'called', label: 'Called' },
            { value: 'boarded', label: 'Boarded' },
            { value: 'expired', label: 'Expired' },
            { value: 'cancelled', label: 'Cancelled' },
          ]} />
          <SelectField label="Lane" name="lane" value={filters.lane} onChange={change} options={[
            { value: 'general', label: 'General' },
            { value: 'priority', label: 'Priority' },
          ]} />
          <div className="flex gap-2 md:col-span-2 lg:col-span-4">
            <Button type="submit" loading={loading}>Search</Button>
            <Button type="button" variant="secondary" onClick={clearFilters}>Clear filters</Button>
          </div>
        </form>
      </Panel>

      <Panel title="Booking records">
        <Message>{error}</Message>
        {loading ? <p className="text-sm text-slate-500">Loading bookings…</p> : (
          <Table rows={bookings} columns={[
            { label: 'Student', render: r => r.student?.name ?? '—' },
            { label: 'Student ID', render: r => r.student?.student_id ?? '—' },
            { label: 'Route', render: r => r.route?.name ?? '—' },
            { label: 'Queue', render: r => r.queue_label ?? r.queue_number ?? '—' },
            { label: 'Lane', render: r => <Status value={r.lane} /> },
            { label: 'Status', render: r => <Status value={r.status} /> },
            { label: 'Check-in', render: r => r.arrived_at ? new Date(r.arrived_at).toLocaleString() : '—' },
            { label: 'Type', render: r => r.manual ? 'Manual' : 'Normal' },
          ]} />
        )}
      </Panel>
    </Page>
  )
}

/* --------------------------- PRIORITY REVIEW --------------------------- */

export function OperatorPriority() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('pending')
  const [query, setQuery] = useState('')

  async function reload() {
    setLoading(true)
    setError('')

    try {
      const params = {}
      if (status) params.status = status
      if (query.trim()) params.q = query.trim()
      const response = await client.get('/priority-claims', { params })
      setClaims(getRows(response))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadClaims() {
      try {
        const params = status ? { status } : {}
        const response = await client.get('/priority-claims', { params })

        if (!cancelled) {
          setClaims(getRows(response))
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadClaims()

    return () => {
      cancelled = true
    }
  }, [status])

  async function viewDocument(claim) {
    try {
      const response = await client.get(`/priority-claims/${claim.id}/document`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = claim.document?.original_name || `priority-document-${claim.id}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Page title="Priority review" description="Review submitted priority requests and access their supporting documents.">
      <Panel title="Find priority requests">
        <form onSubmit={event => { event.preventDefault(); reload() }} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-slate-700">Search student</label>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Student name or ID"
              className="block w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </div>
          <div className="sm:w-48">
            <label className="mb-1 block text-sm font-medium text-slate-700">Claim status</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
          </div>
          <div className="self-end">
            <Button type="submit" loading={loading}>Search</Button>
          </div>
        </form>
      </Panel>

      <Panel title="Priority requests">
        <Message>{error}</Message>
        {loading ? <p className="text-sm text-slate-500">Loading requests…</p> : (
          <Table rows={claims} columns={[
            { label: 'Student', render: r => r.student?.name ?? '—' },
            { label: 'Student ID', render: r => r.student?.student_id ?? '—' },
            { label: 'Category', key: 'category' },
            { label: 'Status', render: r => <Status value={r.status} /> },
            { label: 'Submitted', render: r => r.created_at ? new Date(r.created_at).toLocaleDateString() : '—' },
            { label: 'Valid until', render: r => r.valid_until ?? '—' },
            {
              label: 'Document',
              render: r => r.document?.available
                ? <Button size="sm" variant="secondary" onClick={() => viewDocument(r)}>View document</Button>
                : <span className="text-slate-400">Not available</span>,
            },
          ]} />
        )}
        <p className="mt-4 text-xs text-slate-500">
          This operator account can view requests and documents. Approval and rejection are restricted to administrators.
        </p>
      </Panel>
    </Page>
  )
}