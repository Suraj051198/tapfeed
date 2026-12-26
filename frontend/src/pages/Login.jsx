import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import { getErrorMessage } from '../api/api'
import useAuth from '../hooks/useAuth'
import { validateLogin } from '../utils/validation'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    // Clear a field's error as soon as the user edits it.
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateLogin(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setSubmitting(true)
    setServerError('')
    try {
      await login(form.email.trim(), form.password)
      // Go back to the page that sent the user here (ProtectedRoute saves it), or the feed.
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed. Please try again.'))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see what everyone is sharing.">
      <Stack component="form" spacing={2.5} onSubmit={handleSubmit} noValidate>
        {serverError && <Alert severity="error">{serverError}</Alert>}

        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={Boolean(errors.email)}
          helperText={errors.email}
          fullWidth
          autoFocus
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={Boolean(errors.password)}
          helperText={errors.password}
          fullWidth
        />

        <Button type="submit" variant="contained" size="large" loading={submitting} fullWidth>
          Log in
        </Button>

        <Typography variant="body2" color="text.secondary" align="center">
          New to TapFeed?{' '}
          <Link component={RouterLink} to="/signup" sx={{ fontWeight: 600 }}>
            Create an account
          </Link>
        </Typography>
      </Stack>
    </AuthLayout>
  )
}
