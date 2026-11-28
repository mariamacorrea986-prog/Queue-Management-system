import { formatCountdown } from '../utils/time'

// A ring that empties as time runs out, with the time left written in the middle.
// remainingMs and totalMs decide how full the ring is. tone is a Tailwind text colour class for the ring.
export default function CountdownRing({ remainingMs, totalMs, label, tone = 'text-taxi' }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const fraction = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0

  return (
    <div className="relative mx-auto h-40 w-40" role="timer" aria-label={label}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-white/15" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className={`${tone} transition-[stroke-dashoffset] duration-1000 ease-linear`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-bold tabular-nums">
        {formatCountdown(remainingMs)}
      </span>
    </div>
  )
}
