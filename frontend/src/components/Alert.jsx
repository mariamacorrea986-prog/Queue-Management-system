const VARIANTS = {
  error: 'border-red-300 bg-red-50 text-red-900',
  success: 'border-green-300 bg-green-50 text-green-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-900',
  info: 'border-blue-300 bg-blue-50 text-blue-900',
}

// A coloured message box. Props: variant, title, onClose (adds a close button).
export default function Alert({ variant = 'info', title, children, onClose }) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${VARIANTS[variant]}`}
    >
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss message" className="text-lg leading-none opacity-70 hover:opacity-100">
          &times;
        </button>
      )}
    </div>
  )
}
