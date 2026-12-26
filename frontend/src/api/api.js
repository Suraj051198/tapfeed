import axios from 'axios'
import { clearSession, getToken, SESSION_EXPIRED_EVENT } from '../utils/authStorage'

/**
 * Shared axios instance: every API call goes through it.
 * - baseURL comes from VITE_API_URL (see frontend/.env)
 * - the JWT from localStorage is attached to every request
 * - a 401 on an authenticated request logs the user out
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000, // generous, because image uploads can be slow on mobile data
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only react to 401s on requests that carried a token (an expired or
    // invalid session). A 401 from the login form is just a wrong password.
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      clearSession()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  },
)

/** Turns an axios error into a message that can be shown to the user. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ECONNABORTED') return 'The request took too long. Please try again.'
  if (error?.request && !error.response) {
    return 'Cannot reach the server. Check your connection and that the API is running.'
  }
  return fallback
}

export default api
