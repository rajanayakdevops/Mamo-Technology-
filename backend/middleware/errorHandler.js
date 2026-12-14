// ─────────────────────────────────────────────
// backend/middleware/errorHandler.js
// Centralized error handling for backend routes
// ─────────────────────────────────────────────

/**
 * Global error handler middleware for API routes
 * Ensures consistent error response format
 */
export function errorHandler(err, req, res, next) {
  console.error('[API Error]:', {
    url: req.originalUrl,
    method: req.method,
    error: err.message,
    stack: err.stack,
    user: req.user?.id || 'anonymous'
  });

  // Determine status code
  const statusCode = err.status || err.statusCode || 500;

  // Determine error message
  let message = err.message || 'Internal server error';

  // Don't expose internal errors in production
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error';
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
}

/**
 * 404 handler for API routes
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Async error wrapper to catch async errors in route handlers
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}