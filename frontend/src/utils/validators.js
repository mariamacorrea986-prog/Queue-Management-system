// Client-side checks that give instant feedback. The server checks everything again,
// because the browser can never be trusted on its own.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STUDENT_ID = /^[A-Za-z0-9-]+$/

export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Enter your email.'
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

export function validateRegister({ name, email, student_id, password, password_confirmation }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Enter your full name.'
  if (!email.trim()) errors.email = 'Enter your email.'
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.'
  if (!student_id.trim()) errors.student_id = 'Enter your student ID.'
  else if (!STUDENT_ID.test(student_id.trim())) errors.student_id = 'Use only letters, numbers and hyphens.'
  else if (student_id.trim().length > 20) errors.student_id = 'The student ID is too long.'
  if (!password) errors.password = 'Choose a password.'
  else if (password.length < 8) errors.password = 'The password must be at least 8 characters.'
  if (password_confirmation !== password) errors.password_confirmation = 'The passwords do not match.'
  return errors
}
