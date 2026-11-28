// One badge for every status in the system (bookings, trips, priority claims, calls, buses).
// The colour carries the meaning, and the text says it too, so it never depends on colour alone.
const STYLES = {
  // booking
  provisional: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  called: 'bg-violet-100 text-violet-900',
  boarded: 'bg-green-100 text-green-900',
  expired: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-slate-200 text-slate-700',
  // priority claim
  pending: 'bg-amber-100 text-amber-900',
  approved: 'bg-green-100 text-green-900',
  rejected: 'bg-red-100 text-red-900',
  // trip
  scheduled: 'bg-blue-100 text-blue-900',
  boarding: 'bg-violet-100 text-violet-900',
  departed: 'bg-green-100 text-green-900',
  // call outcome
  skipped: 'bg-red-100 text-red-900',
  // bus
  active: 'bg-green-100 text-green-900',
  maintenance: 'bg-amber-100 text-amber-900',
}

export default function StatusBadge({ status }) {
  const style = STYLES[status] || 'bg-slate-100 text-slate-700'

  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}>
      {String(status).replace(/_/g, ' ')}
    </span>
  )
}
