// Turns an Axios error into something a form can show:
//   message     - one sentence for the top of the form
//   fieldErrors - { fieldName: "message" } for Laravel's 422 validation errors, shown next to each field
//   status      - the HTTP status (0 when the server could not be reached)
export function parseApiError(error) {
  if (!error.response) {
    return { status: 0, message: 'Cannot reach the server. Check your connection and try again.', fieldErrors: {} }
  }

  const { status, data } = error.response
  const fieldErrors = {}

  if (status === 422 && data?.errors) {
    for (const [field, messages] of Object.entries(data.errors)) {
      fieldErrors[field] = messages[0] // the first message is enough
    }
  }

  let message = data?.message || 'Something went wrong. Please try again.'
  if (status === 422 && Object.keys(fieldErrors).length > 0) {
    message = 'Please correct the highlighted fields.'
  } else if (status === 429) {
    message = 'Too many attempts. Please wait a minute and try again.'
  } else if (status >= 500) {
    message = 'The server had a problem. Please try again in a moment.'
  }

  return { status, message, fieldErrors }
}
