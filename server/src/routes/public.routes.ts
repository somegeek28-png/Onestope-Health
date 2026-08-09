import { Router } from 'express';
import { asyncHandler } from '../middleware/handlers.js';
import { one, all } from '../db/connection.js';
import { verifyQrToken } from '../services/healthId.service.js';
import { AppError } from '../utils/errors.js';

export const publicRouter = Router();

// Verify a Health ID — returns only non-sensitive identity confirmation.
publicRouter.get('/verify/health-id', asyncHandler(async (req, res) => {
  const healthId = String(req.query.healthId || '').trim().toUpperCase();
  if (healthId.length < 8) throw new AppError('Enter a valid Health ID.', 422, 'INVALID_ID');
  const u = one<any>('SELECT full_name, health_id, blood_group, id_status, gender FROM users WHERE health_id = ?', [healthId]);
  if (!u) throw new AppError('No ONESTOP Health ID matches this number.', 404, 'PATIENT_NOT_FOUND');
  res.json({
    ok: true,
    verified: true,
    name: u.full_name,
    healthId: u.health_id,
    bloodGroup: u.blood_group,
    idStatus: u.id_status,
    // Deliberately no DOB, address or mobile: never expose sensitive data publicly.
  });
}));

// Verify a secure QR token — contains ONLY a token, never medical records.
publicRouter.get('/verify/qr', asyncHandler(async (req, res) => {
  const token = String(req.query.token || '');
  if (!token) throw new AppError('A QR token is required.', 422, 'TOKEN_REQUIRED');
  const qr = verifyQrToken(token);
  const u = one<any>('SELECT full_name, health_id, blood_group, id_status FROM users WHERE id = ?', [qr.patient_id]);
  if (!u) throw new AppError('Patient not found.', 404, 'PATIENT_NOT_FOUND');
  res.json({ ok: true, verified: true, name: u.full_name, healthId: u.health_id, bloodGroup: u.blood_group, idStatus: u.id_status });
}));

// Doctor / specialist finder (public, verified doctors only, demo data)
publicRouter.get('/doctors', asyncHandler(async (req, res) => {
  const specialty = (req.query.specialty as string) || '';
  const city = (req.query.city as string) || '';
  const hospital = (req.query.hospital as string) || '';

  const rows = all<any>(
    `SELECT u.id as user_id, u.full_name as name, u.address, u.email, d.specialty, d.organization
     FROM doctors d JOIN users u ON u.id = d.user_id
     WHERE d.status = 'verified'
       AND (? = '' OR d.specialty LIKE '%' || ? || '%')
       AND (? = '' OR COALESCE(u.address,'') LIKE '%' || ? || '%')
       AND (? = '' OR COALESCE(d.organization,'') LIKE '%' || ? || '%')
     ORDER BY d.specialty LIMIT 50`,
    [specialty, specialty, city, city, hospital, hospital]
  );
  const specialties = all<any>('SELECT DISTINCT specialty FROM doctors WHERE status = \'verified\' ORDER BY specialty');
  const cities = all<any>('SELECT DISTINCT COALESCE(u.address, \'Unspecified\') as city FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.status = \'verified\'');
  res.json({ ok: true, doctors: rows, specialties: specialties.map((s) => s.specialty), cities: cities.map((c) => c.city).filter((c) => c !== 'Unspecified') });
}));

publicRouter.get('/hospitals', asyncHandler(async (req, res) => {
  res.json({ ok: true, hospitals: all<any>('SELECT * FROM hospitals WHERE verified = 1 ORDER BY name') });
}));

// Fictional demo statistics for the landing page
publicRouter.get('/stats', asyncHandler(async (_req, res) => {
  const healthIds = all<any>('SELECT COUNT(*) as c FROM users WHERE health_id IS NOT NULL')[0]?.c ?? 0;
  const records = all<any>('SELECT (SELECT COUNT(*) FROM consultations) + (SELECT COUNT(*) FROM medications) + (SELECT COUNT(*) FROM lab_reports) + (SELECT COUNT(*) FROM vaccinations) + (SELECT COUNT(*) FROM surgeries) as c')[0]?.c ?? 0;
  res.json({
    ok: true,
    stats: {
      // Fictional demonstration figures
      citizensCovered: 1250000 + healthIds * 137,
      healthIdsIssued: 48200 + healthIds,
      recordsConnected: 130000 + records * 8,
      verifiedProfessionals: 2340 + (all<any>('SELECT COUNT(*) as c FROM doctors WHERE status = \'verified\'')[0]?.c ?? 0) * 3,
      partnerHospitals: 128 + (all<any>('SELECT COUNT(*) as c FROM hospitals')[0]?.c ?? 0),
      avgResponseMs: 240,
    },
  });
}));
