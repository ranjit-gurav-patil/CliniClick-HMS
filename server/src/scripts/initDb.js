import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { initializeDatabase } from '../services/initService.js';
import { logger } from '../utils/logger.js';

async function run() {
  try {
    await connectDatabase();
    const summary = await initializeDatabase({ syncAllIndexes: true });
    logger.info('db:init finished successfully', summary);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    logger.error('db:init failed', { message: err.message });
    await disconnectDatabase();
    process.exit(1);
  }
}

run();
