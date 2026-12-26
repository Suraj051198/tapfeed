import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import AuthProvider from './context/AuthProvider'
import api from './api/api'
import theme from './theme'
import { testUser } from './test/utils'

vi.mock('./api/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, default: { get: vi.fn(), post: vi.fn() } }
})

// Uses the real AuthProvider (and so localStorage), unlike the component tests.
function renderApp(route = '/') {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

function logInAs(user) {
  localStorage.setItem('tapfeed_token', 'stored-token')
  localStorage.setItem('tapfeed_user', JSON.stringify(user))
  api.get.mockImplementation((url) =>
    url === '/auth/me'
      ? Promise.resolve({ data: { user } })
      : Promise.resolve({ data: { posts: [], page: 1, hasMore: false } }),
  )
}

afterEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
})

describe('App routing', () => {
  it('sends logged-out visitors from the feed to the login page', () => {
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('shows the signup page at /signup', () => {
    renderApp('/signup')

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
  })

  it('opens the feed for a logged-in user (token from localStorage)', async () => {
    logInAs(testUser)
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Social feed' })).toBeInTheDocument()
    expect(screen.getByText('Asha Patel')).toBeInTheDocument()
    expect(await screen.findByText('No posts yet')).toBeInTheDocument()
  })

  it('sends a logged-in user away from /login to the feed', () => {
    logInAs(testUser)
    renderApp('/login')

    expect(screen.getByRole('heading', { name: 'Social feed' })).toBeInTheDocument()
  })

  it('logging in through the form stores the token in localStorage and opens the feed', async () => {
    api.post.mockResolvedValueOnce({ data: { token: 'fresh-token', user: testUser } })
    api.get.mockResolvedValue({ data: { posts: [], page: 1, hasMore: false } })
    renderApp('/')

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'asha@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Social feed' })).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'asha@example.com', password: 'secret123' })
    expect(localStorage.getItem('tapfeed_token')).toBe('fresh-token')
    expect(JSON.parse(localStorage.getItem('tapfeed_user'))).toEqual(testUser)
  })

  it('logs out: clears the stored session and shows the login page', async () => {
    logInAs(testUser)
    renderApp('/')
    await screen.findByText('No posts yet')

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(localStorage.getItem('tapfeed_token')).toBeNull()
    expect(localStorage.getItem('tapfeed_user')).toBeNull()
  })
})
