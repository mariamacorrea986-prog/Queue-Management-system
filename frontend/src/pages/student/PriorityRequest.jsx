import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import Spinner from '../../components/Spinner'
import { parseApiError } from '../../utils/errors'

const CATEGORIES = [
  { value: 'pregnant', label: 'Pregnancy' },
  { value: 'with_child', label: 'Travelling with a child' },
  { value: 'disability', label: 'Disability or mobility support' },
  { value: 'sick', label: 'Temporary illness or health-related need' },
]

function prettyDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

export default function PriorityRequest() {
  const [category, setCategory] = useState('')
  const [file, setFile] = useState(null)
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      const response = await client.get('/priority-claims/mine')
      setClaims(response.data.data || [])
    } catch (err) {
      setError(parseApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadInitialClaims() {
      try {
        const response = await client.get('/priority-claims/mine')

        if (!cancelled) {
          setClaims(response.data.data || [])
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

    loadInitialClaims()

    return () => {
      cancelled = true
    }
  }, [])

  async function submit(event) {
    event.preventDefault()
    setWorking(true)
    setError('')
    setMessage('')

    const form = new FormData()
    form.append('category', category)
    form.append('document', file)

    try {
      await client.post('/priority-claims', form)
      setMessage('Your priority request was submitted. You can track its status below.')
      setCategory('')
      setFile(null)
      event.target.reset()
      await load()
    } catch (err) {
      setError(parseApiError(err).message)
    } finally {
      setWorking(false)
    }
  }

  const hasPending = claims.some(claim => claim.status === 'pending')
  const hasApproved = claims.some(claim => claim.status === 'approved')

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Student portal</p>
        <h1 className="mt-1 text-2xl font-bold">Priority request</h1>
        <p className="mt-1 text-slate-600">
          Submit a request for priority-lane eligibility and track the decision.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}

      {!hasPending && !hasApproved && (
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold">New request</h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose the category that applies and attach supporting documentation. The document is stored privately and can only be accessed by authorized reviewers.
            </p>
          </div>

          <div>
            <label htmlFor="category" className="mb-1 block text-sm font-medium">
              Request category
            </label>
            <select
              id="category"
              value={category}
              onChange={e => setCategory(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
            >
              <option value="">Select a category</option>
              {CATEGORIES.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="document" className="mb-1 block text-sm font-medium">
              Supporting document
            </label>
            <input
              id="document"
              type="file"
              required
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={e => setFile(e.target.files?.[0] || null)}
              className="block w-full rounded-lg border border-slate-300 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-medium file:text-blue-800"
            />

            <p className="mt-1 text-xs text-slate-500">
              Accepted formats: PDF, JPG, JPEG or PNG. Maximum size: 5 MB.
            </p>

            {file && (
              <p className="mt-2 text-sm text-slate-600">
                Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Only submit a document that is relevant to your request. Do not include unrelated personal information.
          </div>

          <Button
            type="submit"
            loading={working}
            disabled={!category || !file}
            fullWidth
          >
            Submit priority request
          </Button>
        </form>
      )}

      {hasPending && (
        <Alert variant="warning" title="Request under review">
          You already have a pending request. Please wait for an administrator's decision before submitting another one.
        </Alert>
      )}

      {hasApproved && (
        <Alert variant="success" title="Priority status approved">
          Your priority status is approved. At check-in, the system will place you in the priority lane while the approval remains valid.
        </Alert>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Your request history</h2>
          <Button variant="secondary" size="sm" onClick={load}>
            Refresh
          </Button>
        </div>

        {claims.length ? (
          <div className="mt-4 space-y-3">
            {claims.map(claim => (
              <article key={claim.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    {CATEGORIES.find(item => item.value === claim.category)?.label || claim.category}
                  </p>
                  <StatusBadge status={claim.status} />
                </div>

                <div className="mt-2 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p>Submitted: {prettyDate(claim.created_at)}</p>
                  <p>Reviewed: {prettyDate(claim.reviewed_at)}</p>
                  <p>Supporting document: {claim.document?.available ? 'Attached' : 'Not available'}</p>
                  <p>Valid until: {claim.valid_until || 'No expiry date provided'}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            You have not submitted a priority request.
          </p>
        )}
      </section>
    </div>
  )
}