import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { one, all, run } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';
import { findPatientByHealthId } from '../services/healthId.service.js';
import { getActiveConsent } from '../middleware/consent.guard.js';

export const consentRouter = Router();
consentRouter.use(authRequired);

const RECORD_LABELS: Record<string, string> = {
  consultation: 'Consultations',
  medication: 'Medications',
  prescription: 'Prescriptions',
  vaccination: 'Vaccinations',
  surgery: 'Surgeries',
  lab: 'Lab Reports',
  hospitalization: 'Hospitalizations',
  allergy: 'Allergies',
  chronic: 'Chronic Conditions',
  emergency: 'Emergency Profile',
};

/** Lazily expire consents whose time window has passed. */
function expireConsents(patientId?: string): void {
  if (patientId) {
    run(`UPDATE consents SET status = 'expired' WHERE patient_id = ? AND status = 'approved' AND expires_at IS NOT NULL AND expires_at < datetime('now')`, [patientId]);
  } else {
    run(`UPDATE consents SET status = 'expired' WHERE status = 'approved' AND expires_at IS NOT NULL AND expires_at < datetime('now')`);
  }
}

// --- Professional requests access to a patient by Health ID ---
consentRouter.post(
  '/request',
  requireRole('doctor', 'pharmacist'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      healthId: z.string(),
      records: z.array(z.string()).min(1, 'Select at least one record category.'),
      accessReason: z.string().optional().or(z.literal('')),
      durationMinutes: z.number().int().min(30).max(10080).optional(),
    });
    const body = schema.parse(req.body);
    const user = (req as any).user;

    const patient = findPatientByHealthId(body.healthId.toUpperCase());
    if (patient.id_status !== 'active') throw new AppError('This patient\u2019s Health ID is not active.', 400, 'ID_INACTIVE');

    if (user.role === 'doctor') {
      const d = one<{ status: string }>('SELECT status FROM doctors WHERE user_id = ?', [user.id]);
      if (!d || d.status !== 'verified') throw new AppError('Only verified doctors can request patient access.', 403, 'DOCTOR_UNVERIFIED');
    } else {
      const p = one<{ status: string }>('SELECT status FROM pharmacists WHERE user_id = ?', [user.id]);
      if (!p || p.status !== 'verified') throw new AppError('Only verified pharmacists can request patient access.', 403, 'PHARMACIST_UNVERIFIED');
    }

    const existing = getActiveConsent(user.id, patient.id, user.role);
    if (existing) {
      throw new AppError('You already have active access to this patient.', 409, 'CONSENT_ACTIVE');
    }

    const id = newId('cst');
    const duration = body.durationMinutes ?? null;
    const expiresAt = duration ? new Date(Date.now() + duration * 60000).toISOString() : null;

    run(
      `INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, duration_minutes, expires_at, access_reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [
        id,
        patient.id,
        user.role,
        user.id,
        user.fullName,
        user.role === 'doctor'
          ? one<{ organization: string }>('SELECT organization FROM doctors WHERE user_id = ?', [user.id])?.organization ?? null
          : one<{ organization: string }>('SELECT organization FROM pharmacists WHERE user_id = ?', [user.id])?.organization ?? null,
        JSON.stringify(body.records),
        duration,
        expiresAt,
        body.accessReason || null,
      ]
    );

    const labels = body.records.map((r) => RECORD_LABELS[r] ?? r).join(', ');
    notify(patient.id, 'New access request', `${user.fullName} (${user.role}) requested access to: ${labels}.`, 'consent');
    writeAudit({
      actorType: user.role,
      actorUserId: user.id,
      actorName: user.fullName,
      targetPatientId: patient.id,
      action: 'consent.requested',
      resource: 'consents',
      resourceId: id,
      detail: { records: body.records, duration },
    });

    res.status(201).json({ ok: true, consentId: id });
  })
);

// --- Patient lists their consents (incoming requests + active + history) ---
consentRouter.get(
  '/patient',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const user = (req as any).user;
    expireConsents(user.id);
    const rows = all<any>(
      `SELECT c.*, u.full_name as patient_name FROM consents c
       JOIN users u ON u.id = c.patient_id
       WHERE c.patient_id = ? ORDER BY c.created_at DESC`,
      [user.id]
    );
    res.json({ ok: true, consents: rows.map((c) => ({ ...c, requested_records: JSON.parse(c.requested_records) })) });
  })
);

// --- Professional lists consents they requested ---
consentRouter.get(
  '/professional',
  requireRole('doctor', 'pharmacist'),
  asyncHandler(async (req, res) => {
    const user = (req as any).user;
    expireConsents();
    const rows = all<any>(
      `SELECT c.*, u.full_name as patient_name, u.health_id FROM consents c
       JOIN users u ON u.id = c.patient_id
       WHERE c.requester_user_id = ? ORDER BY c.created_at DESC`,
      [user.id]
    );
    res.json({ ok: true, consents: rows.map((c) => ({ ...c, requested_records: JSON.parse(c.requested_records) })) });
  })
);

// --- Patient approves/denies a request ---
consentRouter.post(
  '/:id/respond',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      action: z.enum(['approved', 'denied']),
      durationMinutes: z.number().int().min(15).max(10080).optional(),
      scope: z.string().optional().or(z.literal('')),
    });
    const body = schema.parse(req.body);
    const user = (req as any).user;
    const id = req.params.id;

    const consent = one<any>('SELECT * FROM consents WHERE id = ? AND patient_id = ?', [id, user.id]);
    if (!consent) throw new AppError('Consent request not found.', 404, 'NOT_FOUND');
    if (consent.status !== 'pending') throw new AppError('This request has already been handled.', 409, 'CONSENT_HANDLED');

    if (body.action === 'approved') {
      const duration = body.durationMinutes ?? consent.duration_minutes ?? 1440;
      const expiresAt = new Date(Date.now() + duration * 60000).toISOString();
      run(
        `UPDATE consents SET status = 'approved', granted_at = datetime('now'), expires_at = ?, duration_minutes = ?, scope = COALESCE(?, scope)
         WHERE id = ?`,
        [expiresAt, duration, body.scope || null, id]
      );
      notify(consent.requester_user_id, 'Access granted', `${user.fullName} granted you access for ${duration} minute(s).`, 'consent');
      writeAudit({
        actorType: 'patient',
        actorUserId: user.id,
        actorName: user.fullName,
        targetPatientId: user.id,
        action: 'consent.approved',
        resource: 'consents',
        resourceId: id,
        detail: { requester: consent.requester_name, duration },
      });
    } else {
      run(`UPDATE consents SET status = 'denied' WHERE id = ?`, [id]);
      notify(consent.requester_user_id, 'Access denied', `${user.fullName} denied your access request.`, 'consent');
      writeAudit({
        actorType: 'patient',
        actorUserId: user.id,
        actorName: user.fullName,
        targetPatientId: user.id,
        action: 'consent.denied',
        resource: 'consents',
        resourceId: id,
      });
    }
    res.json({ ok: true });
  })
);

// --- Patient revokes active access ---
consentRouter.post(
  '/:id/revoke',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const user = (req as any).user;
    const id = req.params.id;
    const consent = one<any>('SELECT * FROM consents WHERE id = ? AND patient_id = ?', [id, user.id]);
    if (!consent) throw new AppError('Consent not found.', 404, 'NOT_FOUND');
    if (consent.status !== 'approved') throw new AppError('Only active access can be revoked.', 409, 'NOT_ACTIVE');

    run(`UPDATE consents SET status = 'revoked' WHERE id = ?`, [id]);
    run('INSERT INTO consent_revocations (id, consent_id, revoked_by, reason) VALUES (?, ?, ?, ?)', [newId('crv'), id, user.id, req.body?.reason || 'Patient revoked access']);
    notify(consent.requester_user_id, 'Access revoked', `${user.fullName} revoked your access to their records.`, 'consent');
    writeAudit({
      actorType: 'patient',
      actorUserId: user.id,
      actorName: user.fullName,
      targetPatientId: user.id,
      action: 'consent.revoked',
      resource: 'consents',
      resourceId: id,
      detail: { requester: consent.requester_name },
    });
    res.json({ ok: true });
  })
);

// --- Controlled emergency access (doctor), logged & time-boxed ---
consentRouter.post(
  '/emergency',
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const schema = z.object({ healthId: z.string(), reason: z.string().min(3, 'Emergency reason is required.') });
    const body = schema.parse(req.body);
    const user = (req as any).user;
    const patient = findPatientByHealthId(body.healthId.toUpperCase());

    const d = one<{ status: string }>('SELECT status FROM doctors WHERE user_id = ?', [user.id]);
    if (!d || d.status !== 'verified') throw new AppError('Only verified doctors can request emergency access.', 403, 'DOCTOR_UNVERIFIED');

    const existing = getActiveConsent(user.id, patient.id, 'doctor');
    if (existing) throw new AppError('You already have active access to this patient.', 409, 'CONSENT_ACTIVE');

    const id = newId('cst');
    const duration = 30;
    const expiresAt = new Date(Date.now() + duration * 60000).toISOString();
    const records = ['consultation', 'medication', 'allergy', 'chronic', 'emergency'];

    run(
      `INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, duration_minutes, expires_at, access_reason, is_emergency, granted_at)
       VALUES (?, ?, 'doctor', ?, ?, ?, ?, 'approved', ?, ?, ?, 1, datetime('now'))`,
      [id, patient.id, user.id, user.fullName,
       one<{ organization: string }>('SELECT organization FROM doctors WHERE user_id = ?', [user.id])?.organization ?? null,
       JSON.stringify(records), duration, expiresAt, body.reason]
    );

    notify(patient.id, 'Emergency access granted', `${user.fullName} was granted 30-minute emergency access for: ${body.reason}.`, 'security');
    writeAudit({
      actorType: 'doctor',
      actorUserId: user.id,
      actorName: user.fullName,
      targetPatientId: patient.id,
      action: 'consent.emergency_granted',
      resource: 'consents',
      resourceId: id,
      detail: { reason: body.reason, duration, expiresAt },
    });

    res.status(201).json({ ok: true, consentId: id, expiresAt });
  })
);
