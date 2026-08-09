import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { one, all, run } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit, listAuditSystem } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';

export const adminRouter = Router();
adminRouter.use(authRequired, requireRole('admin'));

adminRouter.get('/overview', asyncHandler(async (req, res) => {
  const counts = {
    patients: all<any>('SELECT COUNT(*) as c FROM users WHERE role = \'patient\'')[0]?.c ?? 0,
    patientsWithId: all<any>('SELECT COUNT(*) as c FROM users WHERE role = \'patient\' AND health_id IS NOT NULL')[0]?.c ?? 0,
    doctors: all<any>('SELECT COUNT(*) as c FROM doctors')[0]?.c ?? 0,
    doctorsVerified: all<any>('SELECT COUNT(*) as c FROM doctors WHERE status = \'verified\'')[0]?.c ?? 0,
    pharmacists: all<any>('SELECT COUNT(*) as c FROM pharmacists')[0]?.c ?? 0,
    pharmacistsVerified: all<any>('SELECT COUNT(*) as c FROM pharmacists WHERE status = \'verified\'')[0]?.c ?? 0,
    hospitals: all<any>('SELECT COUNT(*) as c FROM hospitals')[0]?.c ?? 0,
    prescriptions: all<any>('SELECT COUNT(*) as c FROM prescriptions')[0]?.c ?? 0,
    dispensing: all<any>('SELECT COUNT(*) as c FROM medication_dispensing')[0]?.c ?? 0,
    consentsActive: all<any>('SELECT COUNT(*) as c FROM consents WHERE status = \'approved\'')[0]?.c ?? 0,
    pendingDoctors: all<any>('SELECT COUNT(*) as c FROM doctors WHERE status = \'pending\'')[0]?.c ?? 0,
    pendingPharmacists: all<any>('SELECT COUNT(*) as c FROM pharmacists WHERE status = \'pending\'')[0]?.c ?? 0,
    emergencyAccess: all<any>('SELECT COUNT(*) as c FROM consents WHERE is_emergency = 1')[0]?.c ?? 0,
  };

  const doctorsBySpecialty = all<any>(
    `SELECT d.specialty, COUNT(*) as c FROM doctors d WHERE d.status = 'verified' GROUP BY d.specialty ORDER BY c DESC LIMIT 8`
  );
  const registrationsLast7 = all<any>(
    `SELECT date(created_at) as day, COUNT(*) as c FROM users WHERE created_at >= date('now', '-7 days') GROUP BY day ORDER BY day`
  );
  const recentActivity = listAuditSystem(15);

  res.json({ ok: true, counts, doctorsBySpecialty, registrationsLast7, recentActivity });
}));

adminRouter.get('/doctors', asyncHandler(async (req, res) => {
  const rows = all<any>(
    `SELECT d.*, u.full_name, u.mobile, u.email, u.health_id, u.created_at as user_created_at, u.status as user_status
     FROM doctors d JOIN users u ON u.id = d.user_id ORDER BY d.created_at DESC`
  );
  res.json({ ok: true, doctors: rows });
}));

adminRouter.get('/pharmacists', asyncHandler(async (req, res) => {
  const rows = all<any>(
    `SELECT p.*, u.full_name, u.mobile, u.email, u.created_at as user_created_at, u.status as user_status
     FROM pharmacists p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC`
  );
  res.json({ ok: true, pharmacists: rows });
}));

adminRouter.get('/patients', asyncHandler(async (req, res) => {
  const rows = all<any>(
    `SELECT u.id, u.full_name, u.mobile, u.email, u.blood_group, u.health_id, u.id_status, u.status, u.created_at,
       (SELECT COUNT(*) FROM medications m WHERE m.patient_id = u.id) as medication_count
     FROM users u WHERE u.role = 'patient' ORDER BY u.created_at DESC`
  );
  res.json({ ok: true, patients: rows });
}));

adminRouter.get('/hospitals', asyncHandler(async (req, res) => {
  res.json({ ok: true, hospitals: all<any>('SELECT * FROM hospitals ORDER BY created_at DESC') });
}));

adminRouter.post('/hospitals', asyncHandler(async (req, res) => {
  const schema = z.object({ name: z.string().min(2), type: z.enum(['hospital', 'clinic']), city: z.string().optional().or(z.literal('')), address: z.string().optional().or(z.literal('')), phone: z.string().optional().or(z.literal('')) });
  const body = schema.parse(req.body);
  const id = newId('hsp');
  run('INSERT INTO hospitals (id, name, type, city, address, phone) VALUES (?, ?, ?, ?, ?, ?)', [id, body.name, body.type, body.city, body.address, body.phone]);
  writeAudit({ actorType: 'admin', actorUserId: (req as any).user.id, actorName: (req as any).user.fullName, action: 'hospital.created', resource: 'hospitals', resourceId: id });
  res.status(201).json({ ok: true, hospitalId: id });
}));

// Verify / reject / suspend a professional
adminRouter.post('/professionals/:type/:id/review', asyncHandler(async (req, res) => {
  const schema = z.object({ action: z.enum(['approved', 'rejected', 'suspended', 'active']), notes: z.string().optional().or(z.literal('')) });
  const body = schema.parse(req.body);
  const type = req.params.type as 'doctor' | 'pharmacist';
  const userId = req.params.id;
  const admin = (req as any).user;

  if (type !== 'doctor' && type !== 'pharmacist') throw new AppError('Invalid professional type.', 400, 'INVALID_TYPE');
  const table = type === 'doctor' ? 'doctors' : 'pharmacists';
  const row = one<any>(`SELECT * FROM ${table} WHERE user_id = ?`, [userId]);
  if (!row) throw new AppError(`${type} not found.`, 404, 'NOT_FOUND');

  const newStatus = body.action === 'approved' ? 'verified' : body.action;
  run(`UPDATE ${table} SET status = ?, verification_notes = COALESCE(?, verification_notes), updated_at = datetime('now') WHERE user_id = ?`, [newStatus, body.notes || null, userId]);
  if (body.action === 'suspended') run("UPDATE users SET status = 'suspended' WHERE id = ?", [userId]);
  if (body.action === 'active') run("UPDATE users SET status = 'active' WHERE id = ?", [userId]);

  const u = one<any>('SELECT full_name, role FROM users WHERE id = ?', [userId]);
  writeAudit({
    actorType: 'admin', actorUserId: admin.id, actorName: admin.fullName, action: `${type}.reviewed`,
    resource: table, resourceId: userId, detail: { action: body.action, notes: body.notes },
  });

  const messages: Record<string, string> = {
    approved: `Congratulations! Your ${type} account has been verified by ONESTOP HEALTH.`,
    rejected: `Your ${type} verification was rejected. Please contact support for details.`,
    suspended: `Your ${type} account has been suspended. Contact support.`,
  };
  if (messages[body.action]) notify(userId, 'Verification update', messages[body.action], 'system');

  res.json({ ok: true, status: newStatus });
}));

adminRouter.get('/audit', asyncHandler(async (req, res) => {
  res.json({ ok: true, audit: listAuditSystem(300) });
}));

adminRouter.get('/consents', asyncHandler(async (req, res) => {
  const rows = all<any>(
    `SELECT c.*, u.full_name as patient_name, u.health_id FROM consents c
     JOIN users u ON u.id = c.patient_id ORDER BY c.created_at DESC LIMIT 200`
  );
  res.json({ ok: true, consents: rows.map((c) => ({ ...c, requested_records: JSON.parse(c.requested_records) })) });
}));

adminRouter.get('/activity', asyncHandler(async (req, res) => {
  res.json({ ok: true, activity: listAuditSystem(100) });
}));
