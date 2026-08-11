import express from 'express';
import cors from 'cors';
import v1Router from './routes/v1Router.js';
import errorHandler from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

export const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Simple HTTP request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// API Routes
app.use('/api/v1', v1Router);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: `Route ${req.method} ${req.originalUrl} not found`,
      status: 404,
      timestamp: new Date().toISOString(),
    },
  });
});

// Centralized Error Handler
app.use(errorHandler);

export default app;
