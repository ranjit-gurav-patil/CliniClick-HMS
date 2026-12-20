import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

// Fail hard in production if required secrets are missing
function requireSecret(name, fallbackDevLength = 48) {
  const val = process.env[name];
  if (val && !val.startsWith('<')) return val;
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  // Ephemeral random dev secret per process boot if unset (never hardcoded)
  return crypto.randomBytes(fallbackDevLength).toString('hex');
}

const rawCors = process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173';

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number.parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: rawCors
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  mongoUri: process.env.MONGODB_URI || '',
  dbName: process.env.DB_NAME || 'dyson_hms',

  jwtSecret: requireSecret('JWT_SECRET'),
  jwtRefreshSecret: requireSecret('JWT_REFRESH_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  bcryptSaltRounds: Math.max(10, Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10)),
  maxFailedLoginAttempts: Number.parseInt(process.env.MAX_FAILED_LOGIN_ATTEMPTS || '5', 10),
  accountLockMinutes: Number.parseInt(process.env.ACCOUNT_LOCK_MINUTES || '15', 10),

  initialSuperadmin: {
    name: process.env.INITIAL_SUPERADMIN_NAME || 'Dysonway Super Admin',
    email: (process.env.INITIAL_SUPERADMIN_EMAIL || '').trim().toLowerCase(),
    password: process.env.INITIAL_SUPERADMIN_PASSWORD || '',
  },

  defaultHospital: {
    name: process.env.DEFAULT_HOSPITAL_NAME || 'Dysonway Care Hospital',
    code: process.env.DEFAULT_HOSPITAL_CODE || 'DCH-001',
  },

  storageDriver: process.env.STORAGE_DRIVER || 'database',
  maxLogoSizeKb: Number.parseInt(process.env.MAX_LOGO_SIZE_KB || '512', 10),
});
