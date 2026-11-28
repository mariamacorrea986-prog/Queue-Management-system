import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { homePath } from '../utils/roles'
import { parseApiError } from '../utils/errors'
import { validateRegister } from '../utils/validators'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Input from '../components/Input'

const EMPTY = { name: '', email: '', student_id: '', password: '', password_confirmation: '' }

// Registration is for students only. Drivers, operators and admins are created by an admin.
export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState(EMPTY)
  const [clientErrors, setClientErrors] = useState({})
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setClientErrors((current) => ({ ...current, [name]: undefined }))
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const errors = validateRegister(values)
    setClientErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        student_id: values.student_id.trim(),
        password: values.password,
        password_confirmation: values.password_confirmation,
      })
      navigate(homePath(user.role), { replace: true })
    } catch (error) {
      const parsed = parseApiError(error)
      setServerErrors(parsed.fieldErrors) // for example "The student id has already been taken."
      setFormError(parsed.message)
      setSubmitting(false)
    }
  }

  // The message under each field: the browser's check first, otherwise the server's.
  const errorFor = (name) => clientErrors[name] || serverErrors[name]

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h2 className="text-xl font-semibold">Create a student account</h2>

      {formError && <Alert variant="error">{formError}</Alert>}

      <Input label="Full name" name="name" autoComplete="name" value={values.name} onChange={handleChange} error={errorFor('name')} />
      <Input label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} error={errorFor('email')} />
      <Input
        label="Student ID"
        name="student_id"
        autoComplete="off"
        value={values.student_id}
        onChange={handleChange}
        error={errorFor('student_id')}
        hint="Your university student ID number."
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange}
        error={errorFor('password')}
        hint="At least 8 characters."
      />
      <Input
        label="Confirm password"
        name="password_confirmation"
        type="password"
        autoComplete="new-password"
        value={values.password_confirmation}
        onChange={handleChange}
        error={errorFor('password_confirmation')}
      />

      <Button type="submit" fullWidth loading={submitting}>
        Create account
      </Button>

      <p className="text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link to="/login" className="font-medium text-blue-700 underline">
          Log in
        </Link>
      </p>
    </form>
  )
}
