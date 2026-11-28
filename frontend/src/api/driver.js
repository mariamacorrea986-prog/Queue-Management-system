import client from './client'

// One small function per endpoint. The driver is never sent: the server knows who is logged in from the token,
// and answers 403 for any trip or call that belongs to another driver.

// date is optional (Y-m-d). Without it the server uses today.
export async function listTrips(date) {
  const { data } = await client.get('/driver/trips', { params: date ? { date } : {} })
  return data.data
}

// { trip, seats: {capacity, priority_seats, taken, available}, called: [...], waiting: [...] }
export async function getManifest(tripId) {
  const { data } = await client.get(`/driver/trips/${tripId}/manifest`)
  return data.data
}

// count is optional: call fewer students than the free seats.
export async function callNext(tripId, count) {
  const { data } = await client.post(`/driver/trips/${tripId}/call-next`, count ? { count } : {})
  return data // { data: [...], meta: { called_count } }
}

export async function boardStudent(callId) {
  const { data } = await client.post(`/booking-calls/${callId}/board`)
  return data.data
}

// Allowed by the server only after the call's deadline.
export async function skipStudent(callId) {
  const { data } = await client.post(`/booking-calls/${callId}/skip`)
  return data.data
}
