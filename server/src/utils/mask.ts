import crypto from 'node:crypto';

/**
 * Mask an identity number (e.g. Aadhaar) so the full value is never
 * stored or exposed. Only a masked view + a secure hash reference is kept.
 */
export function maskIdentityNumber(value: string): string {
  const cleaned = value.replace(/\s+/g, '');
  if (cleaned.length <= 4) return '****';
  return `${cleaned.slice(0, 2)}********${cleaned.slice(-2)}`;
}

/**
 * Secure one-way reference token for an identity record.
 * Used to prove "identity verified" without storing raw identity data.
 */
export function identityRefToken(identityNumber: string, salt: string): string {
  return crypto.createHash('sha256').update(`${identityNumber}|${salt}`).digest('hex').slice(0, 24).toUpperCase();
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function isValidMobile(value: string): boolean {
  return /^[6-9]\d{9}$/.test(value);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
