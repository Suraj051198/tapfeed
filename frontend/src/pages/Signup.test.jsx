import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Signup from './Signup'
import { renderWithProviders } from '../test/utils'

const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Sign up' }))

describe('Signup page', () => {
  it('shows an error for every empty field and does not call signup', () => {
    const { auth } = renderWithProviders(<Signup />, { user: null, route: '/signup' })

    submit()

    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(auth.signup).not.toHaveBeenCalled()
  })

  it('rejects a short name and a short password', () => {
    renderWithProviders(<Signup />, { user: null, route: '/signup' })

    fill('Name', 'A')
    fill('Email', 'asha@example.com')
    fill('Password', '123')
    submit()

    expect(screen.getByText('Name must be at least 2 characters')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument()
  })

  it('signs up with trimmed name and email', () => {
    const { auth } = renderWithProviders(<Signup />, { user: null, route: '/signup' })
    auth.signup.mockResolvedValueOnce({})

    fill('Name', '  Asha Patel ')
    fill('Email', ' asha@example.com ')
    fill('Password', 'secret123')
    submit()

    expect(auth.signup).toHaveBeenCalledWith({ name: 'Asha Patel', email: 'asha@example.com', password: 'secret123' })
  })

  it('shows the API field error under the email field (already registered)', async () => {
    const { auth } = renderWithProviders(<Signup />, { user: null, route: '/signup' })
    auth.signup.mockRejectedValueOnce({
      response: {
        status: 409,
        data: { message: 'An account with this email already exists', errors: { email: 'This email is already registered' } },
      },
    })

    fill('Name', 'Asha Patel')
    fill('Email', 'asha@example.com')
    fill('Password', 'secret123')
    submit()

    expect(await screen.findByText('This email is already registered')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })
})
