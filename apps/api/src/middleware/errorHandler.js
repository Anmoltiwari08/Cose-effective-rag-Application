import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error(`API Error on ${req.method} ${req.originalUrl}: ${err.message}`, { stack: err.stack });

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: statusCode,
      timestamp: new Date().toISOString(),
    },
  });
}

export default errorHandler;
