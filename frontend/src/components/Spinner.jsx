// A small spinning circle for "loading" states. The hidden text is read aloud by screen readers.
const SIZES = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' }

export default function Spinner({ size = 'md', label = 'Loading' }) {
  return (
    <span role="status" className="inline-flex items-center">
      <svg className={`animate-spin text-blue-700 ${SIZES[size]}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  )
}
