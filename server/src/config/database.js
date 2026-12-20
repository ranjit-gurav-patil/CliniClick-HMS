import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let isConnected = false;

export function isMongoUriConfigured() {
  if (!env.mongoUri) return false;
  if (env.mongoUri.includes('<db_username>') || env.mongoUri.includes('<db_password>')) {
    return false;
  }
  return true;
}

export async function connectDatabase() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!isMongoUriConfigured()) {
    throw new Error(
      'MONGODB_URI is not configured. Copy server/.env.example to server/.env and replace <db_username>/<db_password> with real credentials.'
    );
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    isConnected = true;
    logger.info(`MongoDB connected to database "${mongoose.connection.name}"`);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('MongoDB disconnected');
  });

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error', { message: err.message });
  });

  await mongoose.connect(env.mongoUri, {
    dbName: env.dbName,
    autoIndex: !env.isProduction,
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
    dbName: mongoose.connection.name || env.dbName,
    configured: isMongoUriConfigured(),
  };
}
