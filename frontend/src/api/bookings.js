import client from './client'

// One small function per endpoint. The student is never sent: the server knows who is logged in from the token.

// Active routes with their origin and destination stations (the origin holds the coordinates and radius).
export async function listRoutes() {
  const { data } = await client.get('/routes')
  return data.data
}

// The student's active booking (provisional, confirmed or called), or null when there is none.
export async function getCurrentBooking() {
  const { data } = await client.get('/bookings/current')
  return data.data
}

// payload: { route_id, latitude, longitude, accuracy_m, arrived_at, request_id }
export async function checkIn(payload) {
  const { data } = await client.post('/bookings', payload)
  return data.data
}

export async function cancelBooking(id) {
  const { data } = await client.post(`/bookings/${id}/cancel`)
  return data.data
}
