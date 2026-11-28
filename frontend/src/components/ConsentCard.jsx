import { useState } from 'react'
import * as authApi from '../api/auth'
import useAuth from '../context/useAuth'
import { parseApiError } from '../utils/errors'
import Alert from './Alert'
import Button from './Button'

// The location notice. A student must accept it once before the first check-in (the server enforces this too).
export default function ConsentCard() {
  const { refreshUser } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function accept() {
    setSaving(true)
    setError('')
    try {
      await authApi.consent()
      await refreshUser() // the user now has has_consented = true, so the check-in form appears
    } catch (err) {
      setError(parseApiError(err).message)
      setSaving(false)
    }
  }

  return (
    <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-xl font-bold">How we use your location</h2>
      <ul className="space-y-2 text-sm text-slate-700">
        <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" />We read it only when you tap the button, never in the background.</li>
        <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" />It is used for one thing: to confirm you are at the bus station.</li>
        <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" />Your coordinates are erased automatically after a short time. Your booking record is kept.</li>
        <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" />If you cannot use location, the station operator can check you in by hand.</li>
      </ul>
      {error && <Alert variant="error">{error}</Alert>}
      <Button onClick={accept} loading={saving} variant="accent" size="lg" fullWidth>
        I agree, continue
      </Button>
    </section>
  )
}
