import mongoose from 'mongoose';
import os from 'os';
import { getDatabaseStatus } from '../config/database.js';
import * as Models from '../models/index.js';

export async function getSystemHealthReport() {
  const db = getDatabaseStatus();
  const memory = process.memoryUsage();
  const collections = [];

  if (db.readyState === 1) {
    const modelEntries = Object.entries(Models);
    for (const [modelName, Model] of modelEntries) {
      try {
        const count = await Model.estimatedDocumentCount();
        collections.push({
          model: modelName,
          collection: Model.collection.name,
          count,
        });
      } catch {
        collections.push({
          model: modelName,
          collection: Model.collection?.name || modelName,
          count: 0,
        });
      }
    }
    collections.sort((a, b) => a.collection.localeCompare(b.collection));
  }

  return {
    status: db.readyState === 1 ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || 'development',
    database: {
      ...db,
      totalCollections: collections.length,
    },
    system: {
      platform: os.platform(),
      cpus: os.cpus().length,
      memoryRssMb: Math.round(memory.rss / 1024 / 1024),
      heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
      heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
    },
    collections,
  };
}
