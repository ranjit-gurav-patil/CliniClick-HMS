import { connectDatabase, disconnectDatabase } from '../config/database.js';
import * as Models from '../models/index.js';
import { logger } from '../utils/logger.js';

async function run() {
  try {
    await connectDatabase();
    let count = 0;
    for (const [name, Model] of Object.entries(Models)) {
      if (typeof Model?.init === 'function') {
        await Model.init();
        count += 1;
        logger.info(`Indexes ensured for ${name} (${Model.collection.name})`);
      }
    }
    logger.info(`Completed index sync for ${count} models.`);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    logger.error('db:indexes failed', { message: err.message });
    await disconnectDatabase();
    process.exit(1);
  }
}

run();
