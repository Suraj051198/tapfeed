const multer = require('multer');

/** Any request that matched no route. */
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Every error thrown in a route (Express 5 also
 * catches rejected promises from async handlers) ends up here and is sent
 * back as JSON: { message, errors? }.
 */
// Express treats a middleware as an error handler only if it takes 4 arguments,
// so `next` must stay in the signature even though it is unused.
function errorHandler(err, req, res, next) {
  // Errors we raise on purpose (httpError, body-parser) carry a status.
  // Anything else is an unexpected bug.
  const isExpected = Boolean(err.status || err.statusCode);
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.errors;

  if (err instanceof multer.MulterError) {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = 'Image must be 5 MB or smaller';
    else if (err.code === 'LIMIT_UNEXPECTED_FILE') message = 'Send one image, in a field named "image"';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.name === 'ValidationError') {
    // Mongoose validation: collect one message per field.
    status = 400;
    errors = Object.fromEntries(
      Object.entries(err.errors).map(([field, detail]) => [field, detail.message])
    );
    message = Object.values(errors)[0];
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
    errors = undefined;
  } else if (err.code === 11000) {
    // Duplicate key; email is the only unique field.
    status = 409;
    message = 'An account with this email already exists';
    errors = undefined;
  }

  // Unexpected errors: log the stack, and in production don't leak internal
  // details. Deliberate ones (e.g. the 503 "uploads not set up") keep their message.
  if (status >= 500 && !isExpected) {
    if (process.env.NODE_ENV !== 'test') console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Something went wrong';
  }

  res.status(status).json(errors ? { message, errors } : { message });
}

module.exports = { notFound, errorHandler };
