import dotenv from 'dotenv';

dotenv.config();

const requiredInProduction = ['DATABASE_URL', 'JWT_SECRET'];

if (process.env.NODE_ENV === 'production') {
  const missing = requiredInProduction.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

const NOTIFICATION_RISK_LEVELS = ['low', 'moderate', 'high', 'critical'];

const configuredNotificationLevel = (process.env.NOTIFICATION_MIN_RISK_LEVEL || 'high').toLowerCase();

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInteger(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: parseInteger(process.env.BCRYPT_SALT_ROUNDS, 12),
  riskServiceUrl: process.env.RISK_SERVICE_URL || '',
  riskServiceApiKey: process.env.RISK_SERVICE_API_KEY || '',
  riskHistoryLimit: parseInteger(process.env.RISK_HISTORY_LIMIT, 20),
  notificationMinRiskLevel: NOTIFICATION_RISK_LEVELS.includes(configuredNotificationLevel)
    ? configuredNotificationLevel
    : 'high',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  isProduction: process.env.NODE_ENV === 'production',
};
