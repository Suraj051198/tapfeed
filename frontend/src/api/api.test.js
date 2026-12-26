import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api, { getErrorMessage } from './api'
import { SESSION_EXPIRED_EVENT } from '../utils/authStorage'

// Instead of real HTTP, a fake adapter records each request and answers it.
let lastConfig
let respond

beforeEach(() => {
  lastConfig = null
  respond = (config) => Promise.resolve({ data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config })
  api.defaults.adapter = (config) => {
    lastConfig = config
    return respond(config)
  }
})

afterEach(() => {
  localStorage.clear()
})

function unauthorized(config) {
  const response = { data: { message: 'Invalid token' }, status: 401, statusText: 'Unauthorized', headers: {}, config }
  return Promise.reject(new AxiosError('Request failed with status code 401', 'ERR_BAD_REQUEST', config, null, response))
}

describe('api.js axios instance', () => {
  it('uses VITE_API_URL as the base URL', () => {
    expect(api.defaults.baseURL).toBe(import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
  })

  it('adds "Authorization: Bearer <token>" when a token is stored', async () => {
    localStorage.setItem('tapfeed_token', 'abc123')

    await api.get('/posts')

    expect(lastConfig.headers.Authorization).toBe('Bearer abc123')
  })

  it('sends no Authorization header when logged out', async () => {
    await api.get('/posts')

    expect(lastConfig.headers.Authorization).toBeUndefined()
  })

  it('clears the session and fires the expired event on a 401 for a logged-in request', async () => {
    localStorage.setItem('tapfeed_token', 'expired')
    localStorage.setItem('tapfeed_user', '{"id":"u1"}')
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, listener)
    respond = unauthorized

    await expect(api.get('/auth/me')).rejects.toThrow('401')

    expect(localStorage.getItem('tapfeed_token')).toBeNull()
    expect(localStorage.getItem('tapfeed_user')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener)
  })

  it('does not log out on a 401 from the login form (no token sent)', async () => {
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, listener)
    respond = unauthorized

    await expect(api.post('/auth/login', {})).rejects.toThrow('401')

    expect(listener).not.toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener)
  })
})

describe('getErrorMessage', () => {
  it('prefers the message from the API', () => {
    expect(getErrorMessage({ response: { data: { message: 'Post not found' } } })).toBe('Post not found')
  })

  it('explains when the server cannot be reached', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/)
  })

  it('explains a timeout', () => {
    expect(getErrorMessage({ code: 'ECONNABORTED', request: {} })).toMatch(/took too long/)
  })

  it('falls back to the given message', () => {
    expect(getErrorMessage({ response: { data: {} } }, 'Fallback')).toBe('Fallback')
  })
})
