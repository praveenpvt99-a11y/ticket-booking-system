const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err.stack || err.message);

  const statusCode = err.statusCode || (err.status ? err.status : 500);
  let message = err.message || 'Internal Server Error';

  // In production, never leak internal database details, table names, or syntax errors
  if (process.env.NODE_ENV === 'production') {
    if (err.code && (err.code.startsWith('ER_') || err.code === 'PROTOCOL_CONNECTION_LOST')) {
      message = 'A database error occurred while processing your request. Please try again later.';
    } else if (statusCode === 500) {
      message = 'An unexpected server error occurred. Please contact support if the issue persists.';
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { 
      code: err.code,
      stack: err.stack 
    })
  });
};

module.exports = errorHandler;
