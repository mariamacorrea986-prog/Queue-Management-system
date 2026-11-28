import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'
import { setAuthToken, setUnauthorizedHandler } from '../api/client'
import * as authApi from '../api/auth'

const TOKEN_KEY = 'bus_queue_token'

// Browser storage can be blocked (private windows), so every access is wrapped in try/catch.
function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function storeToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage is blocked: the person simply stays logged in until they close the tab.
  }
}

export default function AuthProvider({ children }) {
  // The token is kept in state (the single source of truth) and copied to localStorage
  // so a page refresh does not log the person out.
  const [token, setToken] = useState(() => {
    const stored = readStoredToken()
    setAuthToken(stored) // lets the Axios interceptor use it from the very first request
    return stored
  })
  const [user, setUser] = useState(null)
  // True while we are asking the server "is the stored token still valid, and who is it?"
  const [loading, setLoading] = useState(token !== null)
  // Server time minus phone time, in milliseconds. Used by check-in so a wrong phone clock does not cost a place in the queue.
  const [clockOffsetMs, setClockOffsetMs] = useState(0)

  const startSession = useCallback((newToken, newUser) => {
    setAuthToken(newToken)
    storeToken(newToken)
    setToken(newToken)
    setUser(newUser)
  }, [])

  const clearSession = useCallback(() => {
    setAuthToken(null)
    storeToken(null)
    setToken(null)
    setUser(null)
  }, [])

  // Asks the server for its time. The server's clock reading belongs to the middle of the round trip,
  // so the offset compares it with the midpoint of the phone's start and end times.
  const syncClock = useCallback(async () => {
    try {
      const before = Date.now()
      const { timestamp_ms } = await authApi.getTime()
      const after = Date.now()
      setClockOffsetMs(timestamp_ms - Math.round((before + after) / 2))
    } catch {
      // Keep the previous offset: not being able to read the clock must never block the app.
    }
  }, [])

  // The interceptor calls this when the server says the token is no longer valid.
  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

    // On page load: if a token is stored, check it with the server and load the user.
  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      if (!readStoredToken()) return

      try {
        const restoredUser = await authApi.me()

        if (cancelled) return

        setUser(restoredUser)
        void syncClock()
      } catch (error) {
        if (cancelled) return

        if ([401, 403].includes(error.response?.status)) {
          clearSession()
        }
        // Network error: keep the stored token so the person can try again.
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      cancelled = true
    }
  }, [clearSession, syncClock])

  const login = useCallback(
    async (email, password) => {
      const data = await authApi.login(email, password)
      startSession(data.token, data.user)
      syncClock()
      return data.user
    },
    [startSession, syncClock],
  )

  // Registration always creates a student (the server decides the role).
  const register = useCallback(
    async (values) => {
      const data = await authApi.register(values)
      startSession(data.token, data.user)
      syncClock()
      return data.user
    },
    [startSession, syncClock],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // The token may already be invalid. Log out on this device anyway.
    }
    clearSession()
  }, [clearSession])

  // Reload the user from the server, for example after accepting the location notice.
  const refreshUser = useCallback(async () => {
    const fresh = await authApi.me()
    setUser(fresh)
    return fresh
  }, [])

  // The server's current time, as a number of milliseconds (phone time + offset).
  const serverNow = useCallback(() => Date.now() + clockOffsetMs, [clockOffsetMs])

  const value = useMemo(
    () => ({ user, token, loading, clockOffsetMs, serverNow, login, register, logout, refreshUser }),
    [user, token, loading, clockOffsetMs, serverNow, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
