import client from './client'

// One small function per endpoint, so pages never build URLs themselves.

// Laravel returns {"user": {...}, "token": "..."} for login and register.
export async function login(email, password) {
  const { data } = await client.post('/login', { email, password })
  return data
}

export async function register(values) {
  const { data } = await client.post('/register', values)
  return data
}

export async function logout() {
  await client.post('/logout')
}

// /me and /consent return the user inside a "data" wrapper.
export async function me() {
  const { data } = await client.get('/me')
  return data.data
}

export async function consent() {
  const { data } = await client.post('/consent')
  return data.data
}

// {"server_time": "...", "timestamp_ms": 1792722600123}
export async function getTime() {
  const { data } = await client.get('/time')
  return data
}
