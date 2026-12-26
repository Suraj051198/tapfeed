// Client-side checks that mirror the backend rules, so users get instant
// feedback. The server still validates everything.

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const POST_TEXT_MAX = 1000
export const COMMENT_TEXT_MAX = 500
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/** Returns { field: message }; an empty object means the form is valid. */
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Email is required'
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = 'Enter a valid email address'
  if (!password) errors.password = 'Password is required'
  return errors
}

export function validateSignup({ name, email, password }) {
  const errors = validateLogin({ email, password })
  const trimmedName = name.trim()
  if (!trimmedName) errors.name = 'Name is required'
  else if (trimmedName.length < 2) errors.name = 'Name must be at least 2 characters'
  else if (trimmedName.length > 50) errors.name = 'Name must be at most 50 characters'
  if (password && password.length < 6) errors.password = 'Password must be at least 6 characters'
  return errors
}

/** Returns an error message for an unusable image file, or '' if it's fine. */
export function validateImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Please choose a JPEG, PNG, WEBP or GIF image'
  if (file.size > IMAGE_MAX_BYTES) return 'Image must be 5 MB or smaller'
  return ''
}
