import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

export function otpLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many OTP requests. Try again later.' } },
  });
}

export function authLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } },
  });
}

export function apiLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => (req.ip ?? 'unknown'),
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Slow down.' } },
  });
}
