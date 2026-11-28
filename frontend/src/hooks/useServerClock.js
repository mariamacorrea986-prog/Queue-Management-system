import { useEffect, useState } from 'react'
import useAuth from '../context/useAuth'

// Returns the server's current time in milliseconds and re-renders every second,
// so countdowns tick. It uses the clock offset worked out at login, so a wrong phone clock does not matter.
export default function useServerClock() {
  const { serverNow } = useAuth()
  const [now, setNow] = useState(() => serverNow())

  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), 1000)
    return () => clearInterval(timer)
  }, [serverNow])

  return now
}
