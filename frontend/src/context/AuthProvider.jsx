import { useCallback, useEffect, useMemo, useState } from 'react'
import AuthContext from './AuthContext'
import api from '../api/api'
import {
  clearSession,
  getStoredUser,
  getToken,
  saveSession,
  saveUser,
  SESSION_EXPIRED_EVENT,
} from '../utils/authStorage'

/** Restores the session saved in localStorage (if any) on page load. */
function readStoredSession() {
  const token = getToken()
  const user = getStoredUser()
  return token && user ? { token, user } : null
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession)

  const startSession = useCallback(({ token, user }) => {
    saveSession(token, user)
    setSession({ token, user })
    return user
  }, [])

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/login', { email, password })
      return startSession(data)
    },
    [startSession],
  )

  const signup = useCallback(
    async ({ name, email, password }) => {
      const { data } = await api.post('/auth/signup', { name, email, password })
      return startSession(data)
    },
    [startSession],
  )

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  // api.js fires this event when the server says the token is no longer valid.
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, logout)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, logout)
  }, [logout])

  // On first load, check the stored token with the server and refresh the user.
  // An expired token comes back as 401, and the interceptor above logs out.
  useEffect(() => {
    const token = getToken()
    if (!token) return

    api
      .get('/auth/me')
      .then(({ data }) => {
        // Ignore the answer if the user logged out or switched accounts meanwhile.
        if (getToken() !== token) return
        saveUser(data.user)
        setSession((current) => (current ? { ...current, user: data.user } : current))
      })
      .catch(() => {
        // 401: already handled by the interceptor. Network errors: keep the
        // stored session, so the app still opens when the API is briefly down.
      })
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session),
      login,
      signup,
      logout,
    }),
    [session, login, signup, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
