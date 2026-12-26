/**
 * Creates an Error that carries an HTTP status code.
 * Throw it from any route or middleware; the central error handler
 * (middleware/errorHandler.js) turns it into a JSON response.
 *
 *   throw httpError(404, 'Post not found');
 */
function httpError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

module.exports = httpError;
