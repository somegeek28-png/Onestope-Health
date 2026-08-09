import { one, run } from '../db/connection.js';
import { newId, generateHealthId } from '../utils/id.js';
import { sha256, maskIdentityNumber, identityRefToken, randomToken } from '../utils/mask.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from './audit.service.js';

/**
 * Simulated identity verification. In a real deployment, this calls the
 * national identity/UIDAI gateway (only with user consent) and returns a
 * verified reference token. The full identity number is never stored —
 * only a masked form + a one-way reference hash.
 */
export function simulateIdentityVerification(
  userId: string,
  identityNumber: string,
  requestedHealthId: string,
  actorName: string
): { verified: boolean; masked: string; refToken: string } {
  if (!identityNumber || identityNumber.replace(/\D/g, '').length < 10) {
    throw new AppError('Identity number appears invalid. Please check and retry.', 422, 'IDENTITY_INVALID');
  }

  const masked = maskIdentityNumber(identityNumber);
  const refToken = identityRefToken(identityNumber, userId);
  const verificationId = newId('iv');

  run(
    `INSERT INTO identity_verifications (id, user_id, requested_health_id, identity_ref, aadhaar_masked, method, status, verified_at)
     VALUES (?, ?, ?, ?, ?, 'simulated', 'verified', datetime('now'))`,
    [verificationId, userId, requestedHealthId, refToken, masked]
  );

  writeAudit({
    actorType: 'patient',
    actorUserId: userId,
    actorName,
    action: 'identity.verified',
    resource: 'identity_verification',
    resourceId: verificationId,
    detail: { method: 'simulated', masked },
  });

  return { verified: true, masked, refToken };
}

export function assignHealthId(userId: string): string {
  let healthId = '';
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateHealthId();
    const exists = one<{ c: number }>('SELECT COUNT(*) as c FROM users WHERE health_id = ?', [candidate]);
    if ((exists?.c ?? 0) === 0) {
      healthId = candidate;
      break;
    }
  }
  if (!healthId) throw new AppError('Could not generate a unique Health ID. Please retry.', 500, 'ID_GENERATION_FAILED');

  run("UPDATE users SET health_id = ?, id_status = 'active' WHERE id = ?", [healthId, userId]);
  return healthId;
}

export function createQrToken(patientId: string, purpose: 'verify' | 'temp-access' | 'consent', expiresHours = 168): string {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + expiresHours * 60 * 60 * 1000).toISOString();
  run(
    'INSERT INTO qr_tokens (id, patient_id, token_hash, purpose, expires_at) VALUES (?, ?, ?, ?, ?)',
    [newId('qr'), patientId, sha256(token), purpose, expiresAt]
  );
  return token;
}

export function verifyQrToken(token: string) {
  const row = one<{ patient_id: string; purpose: string; expires_at: string; used: number }>(
    `SELECT patient_id, purpose, expires_at, used FROM qr_tokens
     WHERE token_hash = ? ORDER BY created_at DESC LIMIT 1`,
    [sha256(token)]
  );
  if (!row) throw new AppError('This QR code is invalid or has been revoked.', 404, 'QR_INVALID');
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    throw new AppError('This QR code has expired. Please ask the patient to generate a new one.', 410, 'QR_EXPIRED');
  }
  return row;
}

export function healthIdFromQrToken(token: string): { patientId: string; healthId: string; fullName: string } {
  const qr = verifyQrToken(token);
  const user = one<{ health_id: string; full_name: string }>('SELECT health_id, full_name FROM users WHERE id = ?', [qr.patient_id]);
  if (!user || !user.health_id) throw new AppError('Patient record not found.', 404, 'NOT_FOUND');
  return { patientId: qr.patient_id, healthId: user.health_id, fullName: user.full_name };
}

export function findPatientByHealthId(healthId: string) {
  const row = one(
    `SELECT u.id, u.full_name, u.dob, u.gender, u.mobile, u.email, u.blood_group, u.address,
            u.health_id, u.id_status, u.photo_url,
            (SELECT COUNT(*) FROM medications m WHERE m.patient_id = u.id AND m.status='active') as active_meds
     FROM users u WHERE u.health_id = ?`,
    [healthId]
  );
  if (!row) throw new AppError('No patient found with this Health ID. Please verify the ID.', 404, 'PATIENT_NOT_FOUND');
  return row;
}
