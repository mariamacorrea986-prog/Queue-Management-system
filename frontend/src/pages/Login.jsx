import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { homePath } from '../utils/roles'
import { parseApiError } from '../utils/errors'
import { validateLogin } from '../utils/validators'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Input from '../components/Input'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [values, setValues] = useState({ email: '', password: '' })
  const [clientErrors, setClientErrors] = useState({}) // found in the browser, before sending
  const [serverErrors, setServerErrors] = useState({}) // the server's 422 messages, per field
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    // Typing in a field clears its old error.
    setClientErrors((current) => ({ ...current, [name]: undefined }))
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const errors = validateLogin(values)
    setClientErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const user = await login(values.email.trim(), values.password)
      // Back to the page they were trying to open, or their own home screen.
      navigate(location.state?.from?.pathname || homePath(user.role), { replace: true })
    } catch (error) {
      const parsed = parseApiError(error)
      setServerErrors(parsed.fieldErrors)
      setFormError(parsed.message)
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h2 className="text-xl font-semibold">Log in</h2>

      {formError && <Alert variant="error">{formError}</Alert>}

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={handleChange}
        error={clientErrors.email || serverErrors.email}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={handleChange}
        error={clientErrors.password || serverErrors.password}
      />

      <Button type="submit" fullWidth loading={submitting}>
        Log in
      </Button>

      <p className="text-center text-sm text-slate-600">
        New student?{' '}
        <Link to="/register" className="font-medium text-blue-700 underline">
          Create an account
        </Link>
      </p>
    </form>
  )
}
