import { newId } from '../utils/id.js';
import { run, all } from '../db/connection.js';

export interface AuditEntry {
  actorType: string;
  actorUserId?: string | null;
  actorName?: string;
  targetPatientId?: string | null;
  action: string;
  resource?: string;
  resourceId?: string;
  detail?: unknown;
  ip?: string;
}

export function writeAudit(entry: AuditEntry): void {
  run(
    `INSERT INTO audit_logs
     (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId('aud'),
      entry.actorType,
      entry.actorUserId ?? null,
      entry.actorName ?? null,
      entry.targetPatientId ?? null,
      entry.action,
      entry.resource ?? null,
      entry.resourceId ?? null,
      entry.detail ? JSON.stringify(entry.detail) : null,
      entry.ip ?? null,
    ]
  );
}

export function listAuditForPatient(patientId: string, limit = 100) {
  return all<Record<string, unknown>>(
    `SELECT * FROM audit_logs WHERE target_patient_id = ? ORDER BY created_at DESC LIMIT ?`,
    [patientId, limit]
  );
}

export function listAuditSystem(limit = 200) {
  return all<Record<string, unknown>>(
    `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
}
