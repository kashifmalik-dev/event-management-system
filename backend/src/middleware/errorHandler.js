export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (err, _req, res, _next) => {
  // Operational custom errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // PostgreSQL error codes
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
      detail: err.detail,
    });
  }
  if (err.code === '23503') {
    return res.status(409).json({
      success: false,
      message: 'Operation blocked because related records exist.',
      detail: err.detail,
    });
  }
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Provided data violates a database constraint (check time range, capacity, or status).',
      detail: err.detail,
    });
  }
  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier or input format.',
    });
  }
  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      success: false,
      message: 'Database connection refused. Ensure PostgreSQL is running and backend/.env is configured.',
    });
  }

  console.error('Unhandled API Error:', err);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
  });
};
