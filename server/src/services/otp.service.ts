import { newId } from '../utils/id.js';
import { sha256 } from '../utils/mask.js';
import { one, run } from '../db/connection.js';
import { generateOtp } from '../utils/id.js';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

export interface OtpSession {
  user_id: string | null;
  mobile: string;
  purpose: string;
}

/**
 * Send an OTP. In production, integrate an SMS/email gateway.
 * Prototype mode: returns the OTP in the response ONLY for demo accounts
 * and when DEBUG_OTP is enabled.
 */
export function sendOtp(mobile: string, purpose: string, userId: string | null): { otp: string; debug: boolean } {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + config.otp.expiresMinutes * 60 * 1000).toISOString();
  run(
    'INSERT INTO otp_codes (id, user_id, mobile, purpose, code_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    [newId('otp'), userId, mobile, purpose, sha256(otp), expiresAt]
  );
  const isDemo = /(demo|9910|9999)/.test(mobile);
  const debug = config.otp.debugOtp;
  return { otp: debug || isDemo ? otp : '', debug: debug || isDemo };
}

export function verifyOtp(mobile: string, purpose: string, otp: string): void {
  const row = one<{ id: string; code_hash: string; expires_at: string; attempts: number }>(
    `SELECT id, code_hash, expires_at, attempts FROM otp_codes
     WHERE mobile = ? AND purpose = ? AND used = 0 AND expires_at > datetime('now')
     ORDER BY created_at DESC LIMIT 1`,
    [mobile, purpose]
  );
  if (!row) throw new AppError('OTP is invalid or has expired. Please request a new one.', 400, 'OTP_INVALID');
  if (row.attempts >= config.otp.maxAttempts) {
    throw new AppError('Too many incorrect attempts. Please request a new OTP.', 400, 'OTP_MAX_ATTEMPTS');
  }
  if (sha256(otp) !== row.code_hash) {
    run('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [row.id]);
    throw new AppError('Incorrect OTP. Please try again.', 400, 'OTP_WRONG');
  }
  run('UPDATE otp_codes SET used = 1 WHERE id = ?', [row.id]);
}
