// The student's booking drawn as a bus ticket: route and lane on top, the big content in the middle,
// a torn-off stub at the bottom with the holder's name and ID (so the driver can match the ticket to the person).
// tone: 'dark' (waiting) or 'go' (called). The notches on the dashed line are circles in the page colour.
export default function Ticket({ route, lane, holder, tone = 'dark', children, stub }) {
  const surface = tone === 'go' ? 'bg-leaf' : 'bg-blue-900'

  return (
    <article className={`relative overflow-hidden rounded-3xl text-white shadow-xl ${surface}`}>
      <div className="px-6 pt-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/70">Route</p>
            <h2 className="font-display text-xl font-bold leading-tight">{route || 'Bus route'}</h2>
          </div>
          {lane === 'priority' && (
            <span className="shrink-0 rounded-full bg-taxi px-3 py-1 text-sm font-semibold text-ink">Priority</span>
          )}
        </div>
      </div>

      <div className="px-6 py-8 text-center">{children}</div>

      <div className="relative">
        <div className="border-t-2 border-dashed border-white/30" />
        <span className="absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full bg-mist" aria-hidden="true" />
        <span className="absolute -right-3.5 -top-3.5 h-7 w-7 rounded-full bg-mist" aria-hidden="true" />
      </div>

      <div className="flex items-center justify-between gap-3 px-6 py-5">
        <div className="min-w-0">
          <p className="truncate font-semibold">{holder?.name}</p>
          <p className="text-sm text-white/70">{holder?.student_id}</p>
        </div>
        <div className="shrink-0 text-right text-sm">{stub}</div>
      </div>
    </article>
  )
}
