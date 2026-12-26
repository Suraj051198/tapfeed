import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import { vi } from 'vitest'
import AuthContext from '../context/AuthContext'
import theme from '../theme'

export const testUser = { id: 'u1', name: 'Asha Patel', email: 'asha@example.com' }

/** A post in the same shape the API returns. */
export function makePost(overrides = {}) {
  return {
    id: 'p1',
    user: 'u2',
    username: 'Ravi Kumar',
    text: 'Hello TapFeed',
    imageUrl: '',
    likesCount: 0,
    commentsCount: 0,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Renders a component with the theme, a router and a fake auth context.
 * Pass { user: null } to render as a logged-out visitor.
 */
export function renderWithProviders(ui, { user = testUser, route = '/' } = {}) {
  const auth = {
    user,
    token: user ? 'test-token' : null,
    isAuthenticated: Boolean(user),
    login: vi.fn(),
    signup: vi.fn(),
    logout: vi.fn(),
  }

  function Wrapper({ children }) {
    return (
      <ThemeProvider theme={theme}>
        <AuthContext.Provider value={auth}>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    )
  }

  return { ...render(ui, { wrapper: Wrapper }), auth }
}
