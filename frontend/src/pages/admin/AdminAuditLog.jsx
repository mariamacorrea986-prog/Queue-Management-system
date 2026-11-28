import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'

function getError(error) {
  const errors = error.response?.data?.errors

  if (errors) return Object.values(errors).flat().join(' ')

  return error.response?.data?.message || 'Unable to load audit logs.'
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString()
}

function formatAction(action) {
  return (action || 'Unknown action')
    .replaceAll('.', ' ')
    .replaceAll('_', ' ')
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

function ActionBadge({ action }) {
  return (
    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
      {formatAction(action)}
    </span>
  )
}

function Details({ value }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-400">—</span>
  }

  let formattedValue

  if (typeof value !== 'string') {
    formattedValue = JSON.stringify(value, null, 2)
  } else {
    try {
      formattedValue = JSON.stringify(JSON.parse(value), null, 2)
    } catch {
      formattedValue = value
    }
  }

  return (
    <pre className="max-w-md whitespace-pre-wrap break-words text-xs text-slate-600">
      {formattedValue}
    </pre>
  )
}

export default function AdminAuditLog() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [action, setAction] = useState('')
  const [userId, setUserId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [perPage, setPerPage] = useState('25')

  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 25,
  })

  useEffect(() => {
    let cancelled = false

    async function loadLogs() {
      setLoading(true)
      setError('')

      try {
        const response = await client.get('/admin/audit-logs', {
          params: {
            ...filters,
            page,
            per_page: perPage,
          },
        })

        if (cancelled) return

        const data = response.data

        setLogs(data.data || [])
        setPagination({
          current_page: data.current_page || 1,
          last_page: data.last_page || 1,
          total: data.total || 0,
          per_page: data.per_page || 25,
        })
      } catch (err) {
        if (!cancelled) {
          setError(getError(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadLogs()

    return () => {
      cancelled = true
    }
  }, [filters, page, perPage])

  function applyFilters(event) {
    event.preventDefault()

    setFilters({
      action,
      user_id: userId,
      from,
      to,
    })

    setPage(1)
  }

  function clearFilters() {
    setAction('')
    setUserId('')
    setFrom('')
    setTo('')
    setFilters({})
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review administrative and system activities.
        </p>
      </div>

      <Panel title="Filter audit logs">
        <form
          onSubmit={applyFilters}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Action
            </label>
            <input
              value={action}
              onChange={(event) => setAction(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Search action"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              User ID
            </label>
            <input
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Enter user ID"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              From
            </label>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              To
            </label>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Records per page
            </label>
            <select
              value={perPage}
              onChange={(event) => {
                setPerPage(event.target.value)
                setPage(1)
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit">Apply filters</Button>
            <Button type="button" onClick={clearFilters}>
              Clear
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Activity history">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading audit logs...</p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-slate-500">No audit logs found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">User</th>
                  <th className="px-3 py-3">Action</th>
                  <th className="px-3 py-3">Details</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-3 py-3">
                      {log.user?.name || log.user_id || 'System'}
                    </td>
                    <td className="px-3 py-3">
                      <ActionBadge action={log.action} />
                    </td>
                    <td className="px-3 py-3">
                      <Details value={log.details} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Total records: {pagination.total}
          </p>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              Previous
            </Button>

            <span className="text-sm text-slate-600">
              Page {pagination.current_page} of {pagination.last_page}
            </span>

            <Button
              type="button"
              disabled={page >= pagination.last_page}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  )
}