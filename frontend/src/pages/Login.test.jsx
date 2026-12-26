import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Login from './Login'
import { renderWithProviders } from '../test/utils'

const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('Login page', () => {
  it('shows field errors and does not call login when the form is empty', () => {
    const { auth } = renderWithProviders(<Login />, { user: null, route: '/login' })

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', () => {
    renderWithProviders(<Login />, { user: null, route: '/login' })

    fill('Email', 'not-an-email')
    fill('Password', 'secret123')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
  })

  it('logs in with the trimmed email', () => {
    const { auth } = renderWithProviders(<Login />, { user: null, route: '/login' })
    auth.login.mockResolvedValueOnce({})

    fill('Email', '  asha@example.com ')
    fill('Password', 'secret123')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(auth.login).toHaveBeenCalledWith('asha@example.com', 'secret123')
  })

  it('shows the server message when login fails', async () => {
    const { auth } = renderWithProviders(<Login />, { user: null, route: '/login' })
    auth.login.mockRejectedValueOnce({ response: { data: { message: 'Invalid email or password' } } })

    fill('Email', 'asha@example.com')
    fill('Password', 'wrong-password')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
  })
})
