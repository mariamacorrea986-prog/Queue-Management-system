import { useContext } from 'react'
import { AuthContext } from './AuthContext'

// Usage in any component:  const { user, login, logout } = useAuth()
export default function useAuth() {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return value
}
