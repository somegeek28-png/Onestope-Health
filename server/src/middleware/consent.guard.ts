import { one } from '../db/connection.js';

/**
 * Consent guard used by route-level authorization. A doctor or pharmacist
 * may only access a patient's records while a valid consent exists.
 * Checks are done on the server — never trusted from the client.
 */
export function hasActiveConsent(requesterUserId: string, patientId: string, requesterType: string): boolean {
  const row = one<{ count: number }>(
    `SELECT COUNT(*) as count FROM consents
     WHERE patient_id = ? AND requester_user_id = ? AND requester_type = ?
       AND status = 'approved' AND (expires_at IS NULL OR expires_at > datetime('now'))`,
    [patientId, requesterUserId, requesterType]
  );
  return (row?.count ?? 0) > 0;
}

export function getActiveConsent(requesterUserId: string, patientId: string, requesterType: string) {
  return one(
    `SELECT * FROM consents
     WHERE patient_id = ? AND requester_user_id = ? AND requester_type = ?
       AND status = 'approved' AND (expires_at IS NULL OR expires_at > datetime('now'))
     ORDER BY created_at DESC LIMIT 1`,
    [patientId, requesterUserId, requesterType]
  );
}
