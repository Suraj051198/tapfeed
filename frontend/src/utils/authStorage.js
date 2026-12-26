// Everything that touches localStorage for the login session lives here,
// so api.js and AuthProvider agree on the keys.

const TOKEN_KEY = 'tapfeed_token'
const USER_KEY = 'tapfeed_user'

/** Fired by api.js when the server rejects the stored token (401). */
export const SESSION_EXPIRED_EVENT = 'tapfeed:session-expired'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    // Corrupted value: treat as logged out.
    return null
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
