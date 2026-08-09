import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { one, all, run } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.service.js';
import { notify, listNotifications, markNotificationsRead, unreadCount } from '../services/notification.service.js';
import { getTimeline } from '../services/records.service.js';
import { createQrToken, verifyQrToken } from '../services/healthId.service.js';
import { sha256 } from '../utils/mask.js';

export const patientRouter = Router();
patientRouter.use(authRequired, requireRole('patient'));

const pid = (req: any): string => req.user.id;

patientRouter.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const id = pid(req);
    const profile = one<any>('SELECT * FROM users WHERE id = ?', [id]);
    const timeline = getTimeline(id, 'all', '').slice(0, 6);
    const consents = all<any>(
      `SELECT c.id, c.requester_name, c.requester_type, c.organization, c.status, c.requested_records, c.created_at, c.is_emergency
       FROM consents c WHERE c.patient_id = ? AND c.status = 'pending' ORDER BY c.created_at DESC`,
      [id]
    );
    const counts = {
      medications: all<any>('SELECT COUNT(*) as c FROM medications WHERE patient_id = ? AND status = \'active\'', [id])[0]?.c ?? 0,
      prescriptions: all<any>('SELECT COUNT(*) as c FROM prescriptions WHERE patient_id = ?', [id])[0]?.c ?? 0,
      vaccinations: all<any>('SELECT COUNT(*) as c FROM vaccinations WHERE patient_id = ?', [id])[0]?.c ?? 0,
      appointments: all<any>('SELECT COUNT(*) as c FROM appointments WHERE patient_id = ? AND status != \'cancelled\'', [id])[0]?.c ?? 0,
      labReports: all<any>('SELECT COUNT(*) as c FROM lab_reports WHERE patient_id = ?', [id])[0]?.c ?? 0,
    };
    const upcoming = all<any>('SELECT * FROM appointments WHERE patient_id = ? AND status IN (\'pending\',\'confirmed\') ORDER BY date, time LIMIT 3', [id]);
    res.json({
      ok: true,
      profile,
      timeline,
      counts,
      pendingConsents: consents.map((c) => ({ ...c, requested_records: JSON.parse(c.requested_records) })),
      upcomingAppointments: upcoming,
    });
  })
);

patientRouter.get(
  '/timeline',
  asyncHandler(async (req, res) => {
    const filter = (req.query.filter as string) || 'all';
    const q = (req.query.q as string) || '';
    res.json({ ok: true, timeline: getTimeline(pid(req), filter, q) });
  })
);

function recordsPayload(id: string) {
  return {
    medications: all<any>('SELECT * FROM medications WHERE patient_id = ? ORDER BY start_date DESC', [id]),
    prescriptions: all<any>('SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY issued_at DESC', [id]),
    vaccinations: all<any>('SELECT * FROM vaccinations WHERE patient_id = ? ORDER BY date DESC', [id]),
    surgeries: all<any>('SELECT * FROM surgeries WHERE patient_id = ? ORDER BY date DESC', [id]),
    labReports: all<any>('SELECT * FROM lab_reports WHERE patient_id = ? ORDER BY date DESC', [id]),
    consultations: all<any>('SELECT * FROM consultations WHERE patient_id = ? ORDER BY date DESC', [id]),
    hospitalizations: all<any>('SELECT * FROM hospitalizations WHERE patient_id = ? ORDER BY admission_date DESC', [id]),
    allergies: all<any>('SELECT * FROM allergies WHERE patient_id = ?', [id]),
    chronicConditions: all<any>('SELECT * FROM chronic_conditions WHERE patient_id = ?', [id]),
    dispensing: all<any>('SELECT * FROM medication_dispensing WHERE patient_id = ? ORDER BY dispensed_at DESC', [id]),
  };
}

patientRouter.get('/records', asyncHandler(async (req, res) => res.json({ ok: true, ...recordsPayload(pid(req)) })));

for (const [name, table, order] of [
  ['medications', 'medications', 'start_date'],
  ['prescriptions', 'prescriptions', 'issued_at'],
  ['vaccinations', 'vaccinations', 'date'],
  ['surgeries', 'surgeries', 'date'],
  ['lab-reports', 'lab_reports', 'date'],
  ['consultations', 'consultations', 'date'],
  ['hospitalizations', 'hospitalizations', 'admission_date'],
  ['allergies', 'allergies', 'created_at'],
  ['chronic-conditions', 'chronic_conditions', 'diagnosed_date'],
] as const) {
  patientRouter.get(`/${name}`, asyncHandler(async (req, res) => {
    const rows = all<any>(`SELECT * FROM ${table} WHERE patient_id = ? ORDER BY ${order} DESC`, [pid(req)]);
    res.json({ ok: true, [name]: rows });
  }));
}

patientRouter.get('/dispensing', asyncHandler(async (req, res) => {
  const rows = all<any>('SELECT * FROM medication_dispensing WHERE patient_id = ? ORDER BY dispensed_at DESC', [pid(req)]);
  res.json({ ok: true, dispensing: rows });
}));

patientRouter.get('/emergency-profile', asyncHandler(async (req, res) => {
  const id = pid(req);
  const u = one<any>('SELECT full_name, blood_group, emergency_name, emergency_phone, address FROM users WHERE id = ?', [id]);
  const allergies = all<any>('SELECT allergen, reaction, severity FROM allergies WHERE patient_id = ? AND status = \'active\'', [id]);
  const meds = all<any>('SELECT name, dosage, frequency FROM medications WHERE patient_id = ? AND status = \'active\'', [id]);
  const chronic = all<any>('SELECT condition_name, icd_code FROM chronic_conditions WHERE patient_id = ?', [id]);
  res.json({ ok: true, profile: { ...u, allergies, activeMedications: meds, chronicConditions: chronic } });
}));

patientRouter.get('/health-card', asyncHandler(async (req, res) => {
  const id = pid(req);
  const u = one<any>('SELECT full_name, dob, gender, blood_group, mobile, email, health_id, id_status, photo_url FROM users WHERE id = ?', [id]);
  if (!u?.health_id) throw new AppError('Your Health ID has not been issued yet.', 400, 'NO_HEALTH_ID');
  const allergies = all<any>('SELECT allergen, severity FROM allergies WHERE patient_id = ? AND status = \'active\'', [id]);
  const qrToken = createQrToken(id, 'verify');
  res.json({ ok: true, card: { ...u, allergies }, qrToken });
}));

patientRouter.post('/qr/rotate', asyncHandler(async (req, res) => {
  const token = createQrToken(pid(req), 'verify');
  res.json({ ok: true, qrToken: token });
}));

// Temporary sharing link (secure token, never medical data)
patientRouter.post('/qr/share', asyncHandler(async (req, res) => {
  const schema = z.object({ hours: z.number().int().min(1).max(24).default(1) });
  const { hours } = schema.parse(req.body ?? {});
  const token = createQrToken(pid(req), 'temp-access', hours);
  writeAudit({ actorType: 'patient', actorUserId: pid(req), actorName: one<any>('SELECT full_name FROM users WHERE id = ?', [pid(req)])?.full_name, action: 'qr.shared', detail: { expiresHours: hours } });
  res.json({ ok: true, shareToken: token, expiresHours: hours });
}));

patientRouter.patch('/profile', asyncHandler(async (req, res) => {
  const schema = z.object({
    email: z.string().email().optional().or(z.literal('')),
    bloodGroup: z.string().optional().or(z.literal('')),
    emergencyName: z.string().optional().or(z.literal('')),
    emergencyPhone: z.string().optional().or(z.literal('')),
    address: z.string().optional().or(z.literal('')),
    photoUrl: z.string().optional().or(z.literal('')),
  });
  const body = schema.parse(req.body);
  const id = pid(req);
  const map: Record<string, string> = {
    email: 'email',
    bloodGroup: 'blood_group',
    emergencyName: 'emergency_name',
    emergencyPhone: 'emergency_phone',
    address: 'address',
    photoUrl: 'photo_url',
  };
  const sets: string[] = [];
  const vals: string[] = [];
  for (const key of Object.keys(map)) {
    if (body[key as keyof typeof body] !== undefined) {
      sets.push(`${map[key]} = ?`);
      vals.push(body[key as keyof typeof body] as string);
    }
  }
  if (sets.length > 0) {
    run(`UPDATE users SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`, [...vals, id]);
  }
  res.json({ ok: true, user: one<any>('SELECT * FROM users WHERE id = ?', [id]) });
}));

// Appointments
patientRouter.get('/appointments', asyncHandler(async (req, res) => {
  const rows = all<any>(
    `SELECT a.*, u.full_name as doctor_name FROM appointments a
     LEFT JOIN users u ON u.id = a.doctor_user_id WHERE a.patient_id = ? ORDER BY a.date DESC, a.time DESC`,
    [pid(req)]
  );
  res.json({ ok: true, appointments: rows });
}));

patientRouter.post('/appointments', asyncHandler(async (req, res) => {
  const schema = z.object({
    doctorUserId: z.string(),
    date: z.string(),
    time: z.string(),
    reason: z.string().min(2),
  });
  const body = schema.parse(req.body);
  const doc = one<{ full_name: string }>('SELECT full_name FROM users WHERE id = ? AND role = \'doctor\'', [body.doctorUserId]);
  if (!doc) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');
  const id = newId('apt');
  run('INSERT INTO appointments (id, patient_id, doctor_user_id, date, time, reason, status) VALUES (?, ?, ?, ?, ?, ?, \'pending\')',
    [id, pid(req), body.doctorUserId, body.date, body.time, body.reason]);
  notify(body.doctorUserId, 'New appointment request', `A patient requested an appointment on ${body.date} at ${body.time}.`, 'appointment');
  writeAudit({ actorType: 'patient', actorUserId: pid(req), actorName: doc.full_name ? one<any>('SELECT full_name FROM users WHERE id = ?', [pid(req)])?.full_name : '', action: 'appointment.requested', detail: { doctor: body.doctorUserId, date: body.date, time: body.time } });
  res.status(201).json({ ok: true, appointmentId: id });
}));

patientRouter.post('/appointments/:id/cancel', asyncHandler(async (req, res) => {
  const id = req.params.id;
  const row = one<any>('SELECT * FROM appointments WHERE id = ? AND patient_id = ?', [id, pid(req)]);
  if (!row) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  run(`UPDATE appointments SET status = 'cancelled' WHERE id = ?`, [id]);
  res.json({ ok: true });
}));

// Notifications
patientRouter.get('/notifications', asyncHandler(async (req, res) => {
  res.json({ ok: true, notifications: listNotifications(pid(req)), unread: unreadCount(pid(req)) });
}));

patientRouter.post('/notifications/read', asyncHandler(async (req, res) => {
  markNotificationsRead(pid(req));
  res.json({ ok: true });
}));

// Health card verification QR check
patientRouter.get('/verify-qr', asyncHandler(async (req, res) => {
  const token = req.query.token as string;
  const qr = verifyQrToken(token);
  if (qr.patient_id !== pid(req)) throw new AppError('This QR code belongs to a different patient.', 403, 'FORBIDDEN');
  res.json({ ok: true, verified: true });
}));

patientRouter.get('/qr-token-hash', asyncHandler(async (req, res) => {
  const token = createQrToken(pid(req), 'verify');
  res.json({ ok: true, token });
}));
