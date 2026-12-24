class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'A record with this unique value already exists.' });
  }

  if (err?.code === 'ECONNREFUSED' || err?.code === 'ER_BAD_DB_ERROR') {
    return res.status(503).json({
      message: 'Database connection unavailable. Ensure MySQL is running and schema.sql has been imported.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    err.isOperational || statusCode < 500
      ? err.message
      : 'Internal server error. Please try again later.';

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  return res.status(statusCode).json({ message });
}

module.exports = { AppError, notFoundHandler, errorHandler };
