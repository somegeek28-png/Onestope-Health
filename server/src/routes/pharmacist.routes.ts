import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { one, all, run } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';
import { findPatientByHealthId, healthIdFromQrToken } from '../services/healthId.service.js';
import { getActiveConsent } from '../middleware/consent.guard.js';

export const pharmacistRouter = Router();
pharmacistRouter.use(authRequired, requireRole('pharmacist'));

function requireVerified(req: any): void {
  const p = one<{ status: string }>('SELECT status FROM pharmacists WHERE user_id = ?', [req.user.id]);
  if (!p) throw new AppError('Pharmacist profile not found.', 404, 'NOT_FOUND');
  if (p.status !== 'verified') {
    throw new AppError('Your pharmacy account is awaiting verification. Only verified pharmacists can dispense.', 403, 'PHARMACIST_UNVERIFIED');
  }
}

function resolvePatientWithConsent(req: any, patientId: string): void {
  const consent = getActiveConsent(req.user.id, patientId, 'pharmacist');
  if (!consent) throw new AppError('No active consent from this patient. Request prescription access first.', 403, 'NO_CONSENT');
}

pharmacistRouter.get('/overview', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  requireVerified(req);
  const p = one<any>('SELECT * FROM pharmacists WHERE user_id = ?', [user.id]);
  const pendingRequests = all<any>(
    `SELECT c.id, u.full_name, u.health_id, c.requested_records, c.created_at FROM consents c
     JOIN users u ON u.id = c.patient_id WHERE c.requester_user_id = ? AND c.status = 'pending' ORDER BY c.created_at DESC`,
    [user.id]
  );
  const dispensed = all<any>(
    `SELECT d.*, u.full_name as patient_name FROM medication_dispensing d
     JOIN users u ON u.id = d.patient_id WHERE d.pharmacy_user_id = ? ORDER BY d.dispensed_at DESC LIMIT 20`,
    [user.id]
  );
  const activePatients = all<any>(
    `SELECT u.id, u.full_name, u.health_id FROM consents c JOIN users u ON u.id = c.patient_id
     WHERE c.requester_user_id = ? AND c.requester_type = 'pharmacist' AND c.status = 'approved' ORDER BY c.granted_at DESC`,
    [user.id]
  );
  res.json({
    ok: true,
    pharmacy: p,
    pendingRequests: pendingRequests.map((r) => ({ ...r, requested_records: JSON.parse(r.requested_records) })),
    dispensing: dispensed,
    activePatients,
    stats: {
      totalDispensed: all<any>('SELECT COUNT(*) as c FROM medication_dispensing WHERE pharmacy_user_id = ?', [user.id])[0]?.c ?? 0,
      today: all<any>('SELECT COUNT(*) as c FROM medication_dispensing WHERE pharmacy_user_id = ? AND date(dispensed_at) = date(\'now\')', [user.id])[0]?.c ?? 0,
    },
  });
}));

// Lookup patient by Health ID or QR token — returns only basic identity, never history.
pharmacistRouter.post('/patients/lookup', asyncHandler(async (req, res) => {
  requireVerified(req);
  const schema = z.object({ query: z.string().min(3), method: z.enum(['healthId', 'qr']).default('healthId') });
  const body = schema.parse(req.body);
  const user = (req as any).user;

  if (body.method === 'qr') {
    const info = healthIdFromQrToken(body.query);
    writeAudit({ actorType: 'pharmacist', actorUserId: user.id, actorName: user.fullName, targetPatientId: info.patientId, action: 'patient.verified_by_qr', detail: { healthId: info.healthId } });
    return res.json({ ok: true, patient: findPatientByHealthId(info.healthId) });
  }
  const patient = findPatientByHealthId(body.query.toUpperCase());
  writeAudit({ actorType: 'pharmacist', actorUserId: user.id, actorName: user.fullName, targetPatientId: patient.id, action: 'patient.verified', detail: { healthId: body.query.toUpperCase() } });
  res.json({ ok: true, patient });
}));

// Verify a prescription is real and issued for this patient
pharmacistRouter.post('/prescriptions/verify', asyncHandler(async (req, res) => {
  requireVerified(req);
  const schema = z.object({ prescriptionNo: z.string().min(3), healthId: z.string().min(8) });
  const body = schema.parse(req.body);
  const user = (req as any).user;

  const patient = findPatientByHealthId(body.healthId.toUpperCase());
  const rx = one<any>('SELECT * FROM prescriptions WHERE prescription_no = ?', [body.prescriptionNo]);
  if (!rx) throw new AppError('Prescription not found. Verify the number and try again.', 404, 'RX_NOT_FOUND');
  if (rx.patient_id !== patient.id) throw new AppError('This prescription does not belong to the presented Health ID.', 403, 'RX_PATIENT_MISMATCH');
  if (rx.status === 'dispensed') throw new AppError('This prescription has already been fully dispensed.', 409, 'RX_ALREADY_DISPENSED');
  if (rx.status === 'revoked' || rx.status === 'expired') throw new AppError('This prescription is no longer valid.', 410, 'RX_INVALID');
  if (rx.valid_until && new Date(rx.valid_until).getTime() < Date.now()) throw new AppError('This prescription has expired.', 410, 'RX_EXPIRED');

  const items = JSON.parse(rx.items);
  writeAudit({ actorType: 'pharmacist', actorUserId: user.id, actorName: user.fullName, targetPatientId: patient.id, action: 'prescription.verified', resource: 'prescriptions', resourceId: rx.id, detail: { prescriptionNo: body.prescriptionNo } });
  res.json({
    ok: true,
    prescription: {
      id: rx.id,
      prescriptionNo: rx.prescription_no,
      doctorName: rx.doctor_name,
      issuedAt: rx.issued_at,
      validUntil: rx.valid_until,
      diagnosis: rx.diagnosis,
      status: rx.status,
      items,
    },
  });
}));

// Dispense medicine: records medicine, quantity, prescription, doctor, pharmacy, pharmacist, date/time, status.
pharmacistRouter.post('/dispense', asyncHandler(async (req, res) => {
  requireVerified(req);
  const user = (req as any).user;
  const schema = z.object({
    prescriptionNo: z.string().min(3),
    healthId: z.string().min(8),
    medicines: z.array(z.object({
      name: z.string().min(1),
      quantity: z.string(),
      doseInstructions: z.string().optional().or(z.literal('')),
    })).min(1, 'Select at least one medicine to dispense.'),
  });
  const body = schema.parse(req.body);

  const patient = findPatientByHealthId(body.healthId.toUpperCase());
  resolvePatientWithConsent(req, patient.id);

  const rx = one<any>('SELECT * FROM prescriptions WHERE prescription_no = ? AND patient_id = ?', [body.prescriptionNo, patient.id]);
  if (!rx) throw new AppError('Prescription not found for this patient.', 404, 'RX_NOT_FOUND');
  if (rx.status === 'dispensed') throw new AppError('This prescription is already fully dispensed.', 409, 'RX_ALREADY_DISPENSED');

  const pharm = one<any>('SELECT * FROM pharmacists WHERE user_id = ?', [user.id]);
  const doctor = one<any>('SELECT full_name FROM users WHERE id = ?', [rx.doctor_user_id]);

  for (const med of body.medicines) {
    const dId = newId('disp');
    run(
      `INSERT INTO medication_dispensing (id, patient_id, prescription_id, pharmacy_user_id, pharmacy_name, pharmacist_name, medicine_name, quantity, dose_instructions, dispensed_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), 'dispensed')`,
      [dId, patient.id, rx.id, user.id, pharm.pharmacy_name, user.fullName, med.name, med.quantity, med.doseInstructions || null]
    );
    // Reflect the dispensed medicine in the patient's active medication list
    run(
      `INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status, notes)
       VALUES (?, ?, ?, ?, ?, 'oral', ?, datetime('now'), 'active', ?)`,
      [newId('med'), patient.id, med.name, med.doseInstructions || '', 'as dispensed', doctor?.full_name ?? rx.doctor_name, `Dispensed by ${pharm.pharmacy_name}`]
    );
  }

  run(`UPDATE prescriptions SET status = 'dispensed' WHERE id = ?`, [rx.id]);
  writeAudit({
    actorType: 'pharmacist', actorUserId: user.id, actorName: user.fullName, targetPatientId: patient.id,
    action: 'medication.dispensed', resource: 'prescriptions', resourceId: rx.id,
    detail: { prescriptionNo: body.prescriptionNo, medicines: body.medicines.map((m) => m.name), pharmacy: pharm.pharmacy_name },
  });
  notify(patient.id, 'Medicine dispensed', `${user.fullName} dispensed ${body.medicines.map((m) => m.name).join(', ')} from ${pharm.pharmacy_name}.`, 'prescription');
  notify(rx.doctor_user_id, 'Prescription dispensed', `Prescription ${body.prescriptionNo} was dispensed by ${user.fullName}.`, 'prescription');

  res.status(201).json({ ok: true, dispensed: body.medicines.length });
}));

pharmacistRouter.get('/dispensing', asyncHandler(async (req, res) => {
  requireVerified(req);
  const rows = all<any>('SELECT * FROM medication_dispensing WHERE pharmacy_user_id = ? ORDER BY dispensed_at DESC', [(req as any).user.id]);
  res.json({ ok: true, dispensing: rows });
}));
