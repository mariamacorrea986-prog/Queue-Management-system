// A summary tile: a coloured icon circle, a small label, a big value and an optional note. Used on the staff dashboards.
// tone picks the colour of the icon circle: blue | amber | green | violet.
const TONES = {
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-taxi-soft text-amber-800',
  green: 'bg-leaf-soft text-leaf',
  violet: 'bg-violet-100 text-violet-700',
}

export default function StatCard({ icon, label, value, note, tone = 'blue' }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${TONES[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="font-display text-3xl font-bold leading-tight">{value}</p>
        {note && <p className="text-xs text-slate-500">{note}</p>}
      </div>
    </div>
  )
}
