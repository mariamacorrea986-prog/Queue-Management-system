// A labelled text field with a place for an error message (client-side or from the server's 422 response).
// Props: label, name, type, value, onChange, error, hint. Other props (autoComplete, placeholder...) go to <input>.
export default function Input({ label, name, id, type = 'text', value, onChange, error, hint, className = '', ...rest }) {
  const inputId = id || name
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        // text-base (16px) stops iPhones from zooming in when the field is tapped.
        className={`block w-full rounded-lg border px-3 py-2.5 text-base focus:outline-2 focus:outline-offset-0 ${
          error ? 'border-red-600 focus:outline-red-600' : 'border-slate-300 focus:outline-blue-700'
        }`}
        {...rest}
      />
      {error && (
        <p id={`${inputId}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1 text-sm text-slate-500">
          {hint}
        </p>
      )}
    </div>
  )
}
