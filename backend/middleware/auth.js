const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

/**
 * Protects a route: requires "Authorization: Bearer <token>".
 * On success, req.user is the logged-in User document.
 */
async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw httpError(401, 'Please log in to continue');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Your session has expired. Please log in again'
        : 'Invalid token. Please log in again';
    throw httpError(401, message);
  }

  // Load the user so a token for a deleted account stops working.
  const user = await User.findById(payload.id);
  if (!user) {
    throw httpError(401, 'This account no longer exists');
  }

  req.user = user;
  next();
}

module.exports = requireAuth;
