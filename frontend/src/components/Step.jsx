// One step of a short sequence (here: route, location, check in). A rail on the left joins the steps.
// state: 'todo' | 'active' | 'done'. A done step shows a tick instead of its number.
export default function Step({ number, title, state, last = false, children }) {
  const circle =
    state === 'done'
      ? 'bg-leaf text-white'
      : state === 'active'
        ? 'bg-blue-900 text-white'
        : 'bg-slate-200 text-slate-500'

  return (
    <li className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-bold ${circle}`}>
          {state === 'done' ? (
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-label="Done">
              <path d="M4 10.5l4 4 8-9" />
            </svg>
          ) : (
            number
          )}
        </span>
        {!last && <span className={`mt-1 w-0.5 flex-1 ${state === 'done' ? 'bg-leaf' : 'bg-slate-200'}`} aria-hidden="true" />}
      </div>
      <div className={`min-w-0 flex-1 ${last ? '' : 'pb-7'}`}>
        <h2 className={`mb-2 font-display text-lg font-bold ${state === 'todo' ? 'text-slate-500' : ''}`}>{title}</h2>
        {children}
      </div>
    </li>
  )
}
