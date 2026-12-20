import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase, isMongoUriConfigured } from './config/database.js';
import { initializeDatabase } from './services/initService.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  const app = createApp();

  if (isMongoUriConfigured()) {
    try {
      await connectDatabase();
      await initializeDatabase({ syncAllIndexes: true });
    } catch (err) {
      logger.error('Database startup initialization failed', { message: err.message });
      if (env.isProduction) {
        process.exit(1);
      }
      logger.warn('Starting server in degraded mode so /api/v1/health remains reachable while you fix MONGODB_URI.');
    }
  } else {
    logger.warn(
      'MONGODB_URI is missing or still uses placeholder credentials. Copy server/.env.example to server/.env and update it.'
    );
  }

  const server = app.listen(env.port, () => {
    logger.info(`Dysonway HMS API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
