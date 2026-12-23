// An error that carries the HTTP status to send back.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// For requests that match no route.
function notFound(req, res, next) {
  next(new HttpError(404, 'Route not found'));
}

// Express knows this is an error handler because it has four arguments.
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status = err.status || 500;
  let message = err.message;
  let { details } = err;

  if (err.type === 'entity.parse.failed') {
    message = 'Invalid JSON body';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 400;
    message = 'This record already exists';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong';
    details = undefined;
  }

  res.status(status).json({ error: { message, details } });
}

module.exports = { HttpError, notFound, errorHandler };
