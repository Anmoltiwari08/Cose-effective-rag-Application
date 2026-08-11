import app from './app.js';
import config from './config/index.js';
import mongoose from 'mongoose';
import { logger } from './utils/logger.js';

const PORT = config.port;

async function startServer() {
  // Disable Mongoose command buffering so missing MongoDB does not delay requests
  mongoose.set('bufferCommands', false);

  // Attempt MongoDB connection (non-blocking fallback)
  try {
    await mongoose.connect(config.mongo.uri, {
      serverSelectionTimeoutMS: 1500,
    });
    logger.info(`Connected to MongoDB at ${config.mongo.uri}`);
  } catch (err) {
    logger.warn(`MongoDB not available: ${err.message}. Application running with in-memory persistence.`);
  }

  app.listen(PORT, () => {
    logger.info(`API Server running on port ${PORT} in ${config.nodeEnv} mode`);
    logger.info(`Health Check: http://localhost:${PORT}/api/v1/health`);
  });
}

startServer();
