// Shows how far the student is from the station, drawn to scale: the green zone is the allowed radius,
// the dot is the student. The distance is also written in words, so the picture is never the only information.
export default function ProximityMeter({ distance, radius, stationName }) {
  const span = radius * 4 // the bar covers four times the allowed radius
  const dotAt = Math.min(distance, span) / span
  const inside = distance <= radius

  return (
    <div>
      <div className="relative h-4 rounded-full bg-slate-200">
        <div className="absolute inset-y-0 left-0 rounded-full bg-leaf/30" style={{ width: '25%' }} />
        <div className="absolute inset-y-0 left-0 w-1 rounded-full bg-leaf" aria-hidden="true" />
        <div
          className={`absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow ${inside ? 'bg-leaf' : 'bg-taxi'}`}
          style={{ left: `${Math.max(dotAt, 0.02) * 100}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500" aria-hidden="true">
        <span>{stationName}</span>
        <span>{Math.round(span)} m</span>
      </div>
    </div>
  )
}
