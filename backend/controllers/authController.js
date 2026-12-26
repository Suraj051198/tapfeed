const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const { EMAIL_REGEX } = User;

function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/** Reads a string field from the body; anything that isn't a string becomes ''. */
function str(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Returns a { field: message } object; empty means the input is valid. */
function validateSignup({ name, email, password }) {
  const errors = {};
  if (!name) errors.name = 'Name is required';
  else if (name.length < 2 || name.length > 50) errors.name = 'Name must be 2 to 50 characters';

  if (!email) errors.email = 'Email is required';
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Please enter a valid email address';

  if (!password) errors.password = 'Password is required';
  else if (password.length < 6) errors.password = 'Password must be at least 6 characters';
  // bcrypt only uses the first 72 bytes of a password.
  else if (password.length > 72) errors.password = 'Password must be at most 72 characters';

  return errors;
}

// POST /api/auth/signup
async function signup(req, res) {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  // Passwords are not trimmed: spaces are allowed and count.
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const errors = validateSignup({ name, email, password });
  if (Object.keys(errors).length > 0) {
    throw httpError(400, Object.values(errors)[0], errors);
  }

  if (await User.exists({ email })) {
    throw httpError(409, 'An account with this email already exists', {
      email: 'This email is already registered',
    });
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}

// POST /api/auth/login
async function login(req, res) {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    throw httpError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password", so the API
  // doesn't reveal which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(user), user: user.toPublic() });
}

// GET /api/auth/me — lets the frontend check a stored token on page load.
function me(req, res) {
  res.json({ user: req.user.toPublic() });
}

module.exports = { signup, login, me };
