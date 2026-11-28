import { useCallback, useState } from 'react'

// Asks the browser for the phone's position once, when the student taps the button (never in the background).
// status: idle | locating | done | error. position: { latitude, longitude, accuracy_m } when done.
export default function useGeolocation() {
  const [status, setStatus] = useState('idle')
  const [position, setPosition] = useState(null)
  const [error, setError] = useState('')

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('error')
      setError('This browser cannot read your location. Try another browser, or ask the station operator to check you in.')
      return
    }

    setStatus('locating')
    setError('')

    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          accuracy_m: result.coords.accuracy,
          takenAt: Date.now(), // lets check-in refuse a reading that has become old
        })
        setStatus('done')
      },
      (failure) => {
        setPosition(null)
        setStatus('error')
        if (failure.code === failure.PERMISSION_DENIED) {
          setError('Location is blocked. Allow location for this site in your browser settings, then try again.')
        } else if (failure.code === failure.TIMEOUT) {
          setError('Your location took too long. Move to an open area and try again.')
        } else {
          setError('Your location could not be found. Check that location is switched on and try again.')
        }
      },
      // High accuracy uses GPS. maximumAge 0 refuses an old cached position: it must be where the student is now.
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }, [])

  return { status, position, error, locate }
}
