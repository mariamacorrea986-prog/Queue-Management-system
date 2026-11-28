import { useEffect, useState } from 'react'
import client from '../../api/client'

function getRows(response) {
  const result = response.data?.data ?? response.data
  return Array.isArray(result) ? result : result?.data ?? []
}

function getError(error) {
  const errors = error.response?.data?.errors

  if (errors) return Object.values(errors).flat().join(' ')

  return error.response?.data?.message ||
    'Something went wrong. Please try again.'
}

function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-amber-100 text-amber-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    expired: 'bg-slate-100 text-slate-700',
  }

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {status || 'Unknown'}
    </span>
  )
}

export default function AdminPriority() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [status, setStatus] = useState('pending')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')

  const [selectedClaim, setSelectedClaim] = useState(null)
  const [decision, setDecision] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [reason, setReason] = useState('')

  async function fetchClaims() {
    const params = {}

    if (status) params.status = status
    if (search.trim()) params.q = search.trim()

    const response = await client.get('/priority-claims', { params })

    return getRows(response)
  }

  async function loadClaims() {
    setLoading(true)
    setError('')

    try {
      const rows = await fetchClaims()
      setClaims(rows)
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadFilteredClaims() {
      setError('')

      try {
        const params = {}

        if (status) params.status = status
        if (search.trim()) params.q = search.trim()

        const response = await client.get('/priority-claims', { params })

        if (!cancelled) {
          setClaims(getRows(response))
        }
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

    loadFilteredClaims()

    return () => {
      cancelled = true
    }
  }, [status, search])

  function openDecision(claim, action) {
    setSelectedClaim(claim)
    setDecision(action)
    setValidUntil('')
    setReason('')
    setError('')
    setSuccess('')
  }

  function closeDecision() {
    if (processing) return

    setSelectedClaim(null)
    setDecision('')
    setValidUntil('')
    setReason('')
  }

  async function submitDecision(event) {
    event.preventDefault()

    if (!selectedClaim) return

    setProcessing(true)
    setError('')
    setSuccess('')

    try {
      const payload = {}

      if (reason.trim()) {
        payload.reason = reason.trim()
      }

      if (decision === 'approve' && validUntil) {
        payload.valid_until = validUntil
      }

      const endpoint = decision === 'approve'
        ? `/priority-claims/${selectedClaim.id}/approve`
        : `/priority-claims/${selectedClaim.id}/reject`

      await client.patch(endpoint, payload)

      setSuccess(
        decision === 'approve'
          ? 'Priority request approved successfully.'
          : 'Priority request rejected successfully.'
      )

      setSelectedClaim(null)
      setDecision('')
      setValidUntil('')
      setReason('')

      await loadClaims()
    } catch (err) {
      setError(getError(err))
    } finally {
      setProcessing(false)
    }
  }

  async function viewDocument(claim) {
    setError('')

    try {
      const response = await client.get(
        `/priority-claims/${claim.id}/document`,
        { responseType: 'blob' }
      )

      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')

      link.href = url
      link.download =
        claim.document?.original_name ||
        `priority-document-${claim.id}`

      document.body.appendChild(link)
      link.click()
      link.remove()

      URL.revokeObjectURL(url)
    } catch (err) {
      setError(getError(err))
    }
  }

  const pendingCount = claims.filter(
    claim => claim.status === 'pending'
  ).length

  return (
    <div className="space-y-6 p-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Priority Requests
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Review student priority requests and make approval decisions.
          </p>
        </div>

        <button
          onClick={loadClaims}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh requests'}
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Requests displayed</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {claims.length}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-700">Pending in displayed results</p>
          <p className="mt-2 text-3xl font-bold text-amber-800">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <p className="text-sm text-blue-700">Current filter</p>
          <p className="mt-2 text-xl font-bold capitalize text-blue-900">
            {status || 'All statuses'}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Find priority requests
        </h2>

        <form
          onSubmit={event => {
            event.preventDefault()
            setSearch(query)
          }}
          className="flex flex-col gap-4 sm:flex-row"
        >
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Search student
            </label>

            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Enter student name or ID"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="sm:w-52">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Request status
            </label>

            <select
              value={status}
              onChange={event => setStatus(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
              <option value="">All statuses</option>
            </select>
          </div>

          <div className="self-end">
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Requests table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900">
            Submitted requests
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Review the information and supporting documents before making a decision.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading priority requests...
          </div>
        ) : claims.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-medium text-slate-700">
              No priority requests found.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing the status filter or search term.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Student ID</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Submitted</th>
                  <th className="px-5 py-4">Valid until</th>
                  <th className="px-5 py-4">Document</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {claims.map(claim => (
                  <tr key={claim.id} className="hover:bg-slate-50">

                    <td className="px-5 py-4 font-medium text-slate-900">
                      {claim.student?.name || 'Unknown student'}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {claim.student?.student_id || '—'}
                    </td>

                    <td className="px-5 py-4 capitalize text-slate-600">
                      {claim.category || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={claim.status} />
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {claim.created_at
                        ? new Date(claim.created_at).toLocaleDateString()
                        : '—'}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {claim.valid_until || '—'}
                    </td>

                    <td className="px-5 py-4">
                      {claim.document?.available ? (
                        <button
                          onClick={() => viewDocument(claim)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          View document
                        </button>
                      ) : (
                        <span className="text-slate-400">
                          Not available
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      {claim.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => openDecision(claim, 'approve')}
                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700"
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => openDecision(claim, 'reject')}
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Reviewed
                        </span>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approval/rejection dialog */}
      {selectedClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">

            <h2 className="text-xl font-bold text-slate-900">
              {decision === 'approve'
                ? 'Approve priority request'
                : 'Reject priority request'}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Student: {selectedClaim.student?.name || 'Unknown student'}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Category: {selectedClaim.category || '—'}
            </p>

            <form onSubmit={submitDecision} className="mt-5 space-y-4">

              {decision === 'approve' && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Approval valid until (optional)
                  </label>

                  <input
                    type="date"
                    value={validUntil}
                    min={new Date().toLocaleDateString('en-CA')}
                    onChange={event => setValidUntil(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />

                  <p className="mt-1 text-xs text-slate-500">
                    Leave blank if no expiry date is required.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {decision === 'approve'
                    ? 'Reason (optional)'
                    : 'Reason for rejection (optional)'}
                </label>

                <textarea
                  value={reason}
                  onChange={event => setReason(event.target.value)}
                  maxLength={255}
                  rows={3}
                  placeholder="Enter a brief administrative reason..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Do not include private medical information.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeDecision}
                  disabled={processing}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={processing}
                  className={`rounded-lg px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                    decision === 'approve'
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {processing
                    ? 'Processing...'
                    : decision === 'approve'
                      ? 'Confirm approval'
                      : 'Confirm rejection'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}