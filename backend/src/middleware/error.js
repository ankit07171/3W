import ApiError from '../utils/ApiError.js';

export const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    status = 409;
    message = field === 'email' ? 'That email is already registered.' : 'That username is already taken.';
    errors = { [field]: message };
  } else if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = Object.values(errors)[0];
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier.';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    message = 'Image is too large (max 3 MB).';
  } else if (err.name === 'MulterError') {
    status = 400;
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message, errors });
};
