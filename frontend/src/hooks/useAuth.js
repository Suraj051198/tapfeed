import { useContext } from 'react'
import AuthContext from '../context/AuthContext'

/** Access the logged-in user and the login/signup/logout actions. */
export default function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return context
}
