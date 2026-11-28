import axios from 'axios'

// One Axios instance for the whole app. The base URL comes from .env (VITE_API_URL), never hard-coded.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { Accept: 'application/json' }, // so Laravel always answers in JSON
})

// The token lives in the auth context (React state). The context copies it here so the
// interceptor, which is not a React component, can read it.
let authToken = null
let onUnauthorized = null

export function setAuthToken(token) {
  authToken = token
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

// Every request automatically carries the bearer token.
client.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`
  }
  return config
})

// A 401 while we hold a token means the token is no longer valid (expired, logged out elsewhere,
// account deactivated): log out. A 401 from the login form itself ("wrong password") has no token yet,
// so it is left alone and the form shows the message.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && authToken && onUnauthorized) {
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

export default client
