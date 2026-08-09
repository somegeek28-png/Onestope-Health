import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { one, all, run } from '../db/connection.js';
import { newId, generatePrescriptionNo } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';
import { healthIdFromQrToken, findPatientByHealthId } from '../services/healthId.service.js';
import { getTimeline } from '../services/records.service.js';
import { getActiveConsent } from '../middleware/consent.guard.js';

export const doctorRouter = Router();
doctorRouter.use(authRequired, requireRole('doctor'));

function requireVerified(req: any): string {
  const d = one<{ status: string }>('SELECT status FROM doctors WHERE user_id = ?', [req.user.id]);
  if (!d) throw new AppError('Doctor profile not found.', 404, 'NOT_FOUND');
  if (d.status !== 'verified') {
    throw new AppError('Your doctor account is awaiting verification. Only verified doctors can use these features.', 403, 'DOCTOR_UNVERIFIED');
  }
  return d.status;
}

function resolvePatient(req: any): string {
  requireVerified(req);
  const id = (req.params.patientId as string) || (req.body?.patientId as string);
  if (!id) throw new AppError('Patient identifier is required.', 400, 'PATIENT_ID_REQUIRED');
  const consent = getActiveConsent(req.user.id, id, 'doctor');
  if (!consent) throw new AppError('No active consent for this patient. Request access first.', 403, 'NO_CONSENT');
  return id;
}

doctorRouter.get('/overview', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  requireVerified(req);
  const status = one<{ status: string }>('SELECT status FROM doctors WHERE user_id = ?', [user.id])?.status;
  const patients = all<any>(
    `SELECT u.id, u.full_name, u.health_id, u.blood_group, c.requested_records, c.granted_at, c.expires_at, c.status as consent_status
     FROM consents c JOIN users u ON u.id = c.patient_id
     WHERE c.requester_user_id = ? AND c.requester_type = 'doctor' AND c.status = 'approved'
     ORDER BY c.granted_at DESC`,
    [user.id]
  );
  const pendingRequests = all<any>(
    `SELECT c.id, u.full_name, u.health_id, c.requested_records, c.created_at FROM consents c
     JOIN users u ON u.id = c.patient_id WHERE c.requester_user_id = ? AND c.status = 'pending' ORDER BY c.created_at DESC`,
    [user.id]
  );
  const appointments = all<any>(
    `SELECT a.*, u.full_name as patient_name FROM appointments a
     JOIN users u ON u.id = a.patient_id WHERE a.doctor_user_id = ? ORDER BY a.date DESC, a.time DESC LIMIT 10`,
    [user.id]
  );
  const prescriptions = all<any>(
    'SELECT COUNT(*) as c FROM prescriptions WHERE doctor_user_id = ?', [user.id])[0]?.c ?? 0;
  const consentsGranted = patients.length;
  res.json({
    ok: true,
    professionalStatus: status,
    patients: patients.map((p) => ({ ...p, requested_records: JSON.parse(p.requested_records) })),
    pendingRequests: pendingRequests.map((p) => ({ ...p, requested_records: JSON.parse(p.requested_records) })),
    appointments,
    stats: { patients, consentsGranted, prescriptions },
  });
}));

// Lookup patient by Health ID or secure QR token. Returns limited public data.
doctorRouter.post('/patients/lookup', asyncHandler(async (req, res) => {
  requireVerified(req);
  const schema = z.object({ query: z.string().min(3), method: z.enum(['healthId', 'qr']).default('healthId') });
  const body = schema.parse(req.body);
  const user = (req as any).user;

  if (body.method === 'qr') {
    const info = healthIdFromQrToken(body.query);
    writeAudit({ actorType: 'doctor', actorUserId: user.id, actorName: user.fullName, targetPatientId: info.patientId, action: 'patient.verified_by_qr', detail: { healthId: info.healthId } });
    return res.json({ ok: true, patient: findPatientByHealthId(info.healthId) });
  }

  const patient = findPatientByHealthId(body.query.toUpperCase());
  writeAudit({ actorType: 'doctor', actorUserId: user.id, actorName: user.fullName, targetPatientId: patient.id, action: 'patient.verified', detail: { healthId: body.query.toUpperCase() } });
  res.json({ ok: true, patient });
}));

// Authorized patient records (consent-gated)
doctorRouter.get('/patients/:patientId/records', asyncHandler(async (req, res) => {
  const patientId = resolvePatient(req);
  const timeline = getTimeline(patientId, 'all', '');
  const summary = {
    allergies: all<any>('SELECT allergen, reaction, severity FROM allergies WHERE patient_id = ? AND status = \'active\'', [patientId]),
    chronic: all<any>('SELECT condition_name, icd_code, status FROM chronic_conditions WHERE patient_id = ?', [patientId]),
    medications: all<any>('SELECT name, dosage, frequency, route FROM medications WHERE patient_id = ? AND status = \'active\'', [patientId]),
  };
  const profile = one<any>('SELECT id, full_name, dob, gender, blood_group, health_id, address FROM users WHERE id = ?', [patientId]);
  res.json({ ok: true, patient: profile, timeline, summary });
}));

doctorRouter.get('/patients/:patientId/records/:section', asyncHandler(async (req, res) => {
  const patientId = resolvePatient(req);
  const section = req.params.section as string;
  const map: Record<string, string> = {
    consultations: 'consultations', medications: 'medications', prescriptions: 'prescriptions',
    vaccinations: 'vaccinations', surgeries: 'surgeries', 'lab-reports': 'lab_reports',
    hospitalizations: 'hospitalizations', allergies: 'allergies', 'chronic-conditions': 'chronic_conditions',
  };
  const table = map[section];
  if (!table) throw new AppError('Unknown record section.', 404, 'NOT_FOUND');
  const rows = all<any>(`SELECT * FROM ${table} WHERE patient_id = ? ORDER BY created_at DESC`, [patientId]);
  res.json({ ok: true, records: rows });
}));

// Doctor creates a consultation + diagnosis notes
doctorRouter.post('/patients/:patientId/consultations', asyncHandler(async (req, res) => {
  const patientId = resolvePatient(req);
  const user = (req as any).user;
  const schema = z.object({
    date: z.string(),
    reason: z.string().min(2),
    symptoms: z.string().optional().or(z.literal('')),
    diagnosis: z.string().optional().or(z.literal('')),
    notes: z.string().optional().or(z.literal('')),
    hospitalName: z.string().optional().or(z.literal('')),
  });
  const body = schema.parse(req.body);
  const doc = one<any>('SELECT d.organization, u.full_name FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.user_id = ?', [user.id]);
  const id = newId('con');
  run(
    `INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, notes, provider_name, hospital_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, patientId, user.id, body.date, body.reason, body.symptoms, body.diagnosis, body.notes, doc?.full_name ?? user.fullName, body.hospitalName || doc?.organization || null]
  );
  writeAudit({ actorType: 'doctor', actorUserId: user.id, actorName: user.fullName, targetPatientId: patientId, action: 'record.consultation_created', resource: 'consultations', resourceId: id });
  notify(patientId, 'New consultation record', `Dr. ${user.fullName} added a consultation on ${body.date}.`, 'record');
  res.status(201).json({ ok: true, consultationId: id });
}));

// Doctor creates prescription (+ optional medications on active list)
doctorRouter.post('/patients/:patientId/prescriptions', asyncHandler(async (req, res) => {
  const patientId = resolvePatient(req);
  const user = (req as any).user;
  const schema = z.object({
    diagnosis: z.string().min(2, 'Diagnosis is required.'),
    validUntil: z.string().optional().or(z.literal('')),
    items: z.array(z.object({
      medicine: z.string().min(1),
      dosage: z.string(),
      frequency: z.string(),
      duration: z.string(),
      instructions: z.string().optional().or(z.literal('')),
    })).min(1, 'Add at least one medicine.'),
  });
  const body = schema.parse(req.body);
  const doc = one<any>('SELECT u.full_name FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.user_id = ?', [user.id]);
  const doctorName = doc?.full_name ?? user.fullName;
  const id = newId('rx');
  const no = generatePrescriptionNo();
  run(
    `INSERT INTO prescriptions (id, prescription_no, patient_id, doctor_user_id, doctor_name, issued_at, valid_until, diagnosis, items, status)
     VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, 'active')`,
    [id, no, patientId, user.id, doctorName, body.validUntil || null, body.diagnosis, JSON.stringify(body.items)]
  );

  for (const item of body.items) {
    const medId = newId('med');
    run(
      `INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status, notes)
       VALUES (?, ?, ?, ?, ?, 'oral', ?, datetime('now'), 'active', ?)`,
      [medId, patientId, item.medicine, item.dosage, item.frequency, doctorName, item.instructions || null]
    );
  }

  writeAudit({ actorType: 'doctor', actorUserId: user.id, actorName: user.fullName, targetPatientId: patientId, action: 'prescription.created', resource: 'prescriptions', resourceId: id, detail: { no } });
  notify(patientId, 'New prescription', `Dr. ${doctorName} issued prescription ${no}.`, 'prescription');
  res.status(201).json({ ok: true, prescriptionId: id, prescriptionNo: no });
}));

doctorRouter.post('/patients/:patientId/lab-reports', asyncHandler(async (req, res) => {
  const patientId = resolvePatient(req);
  const user = (req as any).user;
  const schema = z.object({
    testName: z.string().min(2),
    category: z.string().default('blood'),
    date: z.string(),
    performedBy: z.string().optional().or(z.literal('')),
    result: z.string().optional().or(z.literal('')),
    normalRange: z.string().optional().or(z.literal('')),
    summary: z.string().optional().or(z.literal('')),
    resultStatus: z.enum(['normal', 'abnormal', 'critical']).default('normal'),
  });
  const body = schema.parse(req.body);
  const id = newId('lab');
  run(
    `INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, patientId, body.testName, body.category, body.date, body.performedBy, body.result, body.normalRange, body.summary, body.resultStatus]
  );
  writeAudit({ actorType: 'doctor', actorUserId: user.id, actorName: user.fullName, targetPatientId: patientId, action: 'record.lab_created', resource: 'lab_reports', resourceId: id });
  notify(patientId, 'New lab report', `Dr. ${user.fullName} uploaded ${body.testName}.`, 'record');
  res.status(201).json({ ok: true, labId: id });
}));

doctorRouter.get('/appointments', asyncHandler(async (req, res) => {
  requireVerified(req);
  const rows = all<any>(
    `SELECT a.*, u.full_name as patient_name FROM appointments a JOIN users u ON u.id = a.patient_id
     WHERE a.doctor_user_id = ? ORDER BY a.date DESC, a.time DESC`,
    [(req as any).user.id]
  );
  res.json({ ok: true, appointments: rows });
}));

doctorRouter.post('/appointments/:id/respond', asyncHandler(async (req, res) => {
  requireVerified(req);
  const schema = z.object({ action: z.enum(['confirmed', 'completed', 'cancelled']) });
  const { action } = schema.parse(req.body);
  const row = one<any>('SELECT * FROM appointments WHERE id = ? AND doctor_user_id = ?', [req.params.id, (req as any).user.id]);
  if (!row) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  run(`UPDATE appointments SET status = ? WHERE id = ?`, [action, row.id]);
  if (action !== 'cancelled') notify(row.patient_id, 'Appointment updated', `Your appointment is now ${action}.`, 'appointment');
  res.json({ ok: true });
}));
