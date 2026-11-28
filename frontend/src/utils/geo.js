// Distance in metres between two GPS points (haversine formula).
// This is the same maths the server uses. On the phone it is only a courtesy ("you are 340 m away"):
// the server repeats the check and has the final say, so changing this code cannot cheat the queue.
const EARTH_RADIUS_M = 6371000

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

export function distanceMetres(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))
}
