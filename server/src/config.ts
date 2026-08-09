import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value === 'true' || value === '1';
}

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3001),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  jwt: {
    secret: process.env.JWT_SECRET ?? 'onestop-health-dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '2h',
  },
  dbFile: process.env.DB_FILE ?? path.resolve(__dirname, '../data/onestop.db'),
  uploadDir: process.env.UPLOAD_DIR ?? path.resolve(__dirname, '../data/uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB ?? 10),
  ai: {
    apiKey: process.env.AI_API_KEY ?? '',
    baseUrl: process.env.AI_BASE_URL ?? 'https://api.deepseek.com/v1',
    model: process.env.AI_MODEL ?? 'deepseek-chat',
    enabled: bool(process.env.AI_ENABLED, true),
  },
  otp: {
    // In production, send real OTPs via an SMS/email gateway.
    // Prototype mode logs the OTP in the response ONLY when debug OTP is enabled.
    debugOtp: bool(process.env.DEBUG_OTP, true),
    expiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES ?? 5),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
  },
} as const;

export const isProduction = config.env === 'production';
