import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { one } from '../db/connection.js';
import { AppError } from '../utils/errors.js';
import type { AuthUser } from '../types.js';

export interface UserRow {
  id: string;
  role: string;
  full_name: string;
  mobile: string;
  health_id: string | null;
  status: string;
}

export function signToken(user: UserRow): string {
  return jwt.sign(
    { sub: user.id, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function authRequired(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED');
  }
  const token = header.slice(7);
  let payload: { sub: string; role: string };
  try {
    payload = jwt.verify(token, config.jwt.secret) as { sub: string; role: string };
  } catch {
    throw new AppError('Your session has expired or is invalid. Please sign in again.', 401, 'SESSION_EXPIRED');
  }

  const row = one<UserRow>('SELECT id, role, full_name, mobile, health_id, status FROM users WHERE id = ?', [payload.sub]);
  if (!row) throw new AppError('Account not found.', 401, 'UNAUTHORIZED');
  if (row.status === 'suspended') throw new AppError('Your account has been suspended. Contact support.', 403, 'SUSPENDED');

  (req as Request & { user?: AuthUser }).user = {
    id: row.id,
    role: row.role as AuthUser['role'],
    fullName: row.full_name,
    mobile: row.mobile,
    healthId: row.health_id,
    status: row.status,
  };
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as Request & { user?: AuthUser }).user;
    if (!user) throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    if (!roles.includes(user.role)) {
      throw new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN');
    }
    next();
  };
}

/**
 * Resolve a patient id from either the authenticated patient or a target
 * `patientId` param/query while enforcing server-side authorization:
 * - patients may only act on their own records
 * - doctors/pharmacists require an active consent for the patient
 */
export function authorizePatientAccess(req: Request, res: Response, next: NextFunction): void {
  const user = (req as Request & { user?: AuthUser }).user;
  if (!user) throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');

  if (user.role === 'patient') {
    (req as Request & { resolvedPatientId?: string }).resolvedPatientId = user.id;
    return next();
  }

  const targetId = (req.query.patientId as string) || (req.params.patientId as string) || (req.body?.patientId as string);
  if (!targetId) throw new AppError('Patient identifier is required.', 400, 'PATIENT_ID_REQUIRED');

  const { hasActiveConsent } = require('./consent.guard');
  if (!hasActiveConsent(user.id, targetId, user.role)) {
    throw new AppError(
      'You do not have active consent to access this patient\u2019s records. Request consent first.',
      403,
      'NO_CONSENT'
    );
  }
  (req as Request & { resolvedPatientId?: string }).resolvedPatientId = targetId;
  next();
}
