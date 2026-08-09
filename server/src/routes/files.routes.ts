import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired } from '../middleware/auth.js';
import { config } from '../config.js';
import { one, all, run } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';
import { hasActiveConsent } from '../middleware/consent.guard.js';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}_${newId('f')}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      cb(new AppError('Unsupported file type. Allowed: PDF, images, TXT, CSV.', 415, 'UNSUPPORTED_FILE'));
      return;
    }
    cb(null, true);
  },
});

export const filesRouter = Router();
filesRouter.use(authRequired);

function resolvePatientId(req: any): string {
  const user = req.user;
  if (user.role === 'patient') return user.id;
  const patientId = (req.body?.patientId as string) || (req.query.patientId as string) || (req.params?.patientId as string);
  if (!patientId) throw new AppError('Patient is required.', 400, 'PATIENT_ID_REQUIRED');
  if (!hasActiveConsent(user.id, patientId, user.role)) throw new AppError('No active consent for this patient.', 403, 'NO_CONSENT');
  return patientId;
}

filesRouter.post(
  '/upload',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const user = (req as any).user;
    const patientId = resolvePatientId(req);
    if (!req.file) throw new AppError('No file was uploaded.', 400, 'NO_FILE');

    const category = (req.body?.category as string) || 'other';
    const org = (req.body?.organization as string) || '';
    const id = newId('up');

    run(
      `INSERT INTO uploads (id, owner_id, patient_id, category, filename, original_name, mime, size, uploader_type, uploader_name, organization)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, user.id, patientId, category, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, user.role, user.fullName, org]
    );
    writeAudit({ actorType: user.role, actorUserId: user.id, actorName: user.fullName, targetPatientId: patientId, action: 'file.uploaded', resource: 'uploads', resourceId: id, detail: { originalName: req.file.originalname, category } });

    if (user.role !== 'patient') {
      notify(patientId, 'Document uploaded', `${user.fullName} uploaded ${req.file.originalname}.`, 'record');
    }

    res.status(201).json({
      ok: true,
      file: { id, originalName: req.file.originalname, category, size: req.file.size, createdAt: new Date().toISOString() },
    });
  })
);

filesRouter.get('/list', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  let rows;
  if (user.role === 'patient') {
    rows = all<any>('SELECT * FROM uploads WHERE patient_id = ? ORDER BY created_at DESC', [user.id]);
  } else {
    const patientId = resolvePatientId(req);
    rows = all<any>('SELECT * FROM uploads WHERE patient_id = ? ORDER BY created_at DESC', [patientId]);
  }
  res.json({ ok: true, files: rows });
}));

filesRouter.get('/:id/download', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  const file = one<any>('SELECT * FROM uploads WHERE id = ?', [req.params.id]);
  if (!file) throw new AppError('File not found.', 404, 'NOT_FOUND');

  const authorized =
    user.role === 'patient' && file.patient_id === user.id ||
    (user.role === 'doctor' || user.role === 'pharmacist') && hasActiveConsent(user.id, file.patient_id, user.role);

  if (!authorized) throw new AppError('You are not authorized to access this file.', 403, 'FORBIDDEN');

  const filePath = path.join(config.uploadDir, file.filename);
  if (!fs.existsSync(filePath)) throw new AppError('File is missing on the server.', 404, 'FILE_MISSING');

  writeAudit({ actorType: user.role, actorUserId: user.id, actorName: user.fullName, targetPatientId: file.patient_id, action: 'file.downloaded', resource: 'uploads', resourceId: file.id });

  res.download(filePath, file.original_name);
}));

filesRouter.delete('/:id', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  const file = one<any>('SELECT * FROM uploads WHERE id = ?', [req.params.id]);
  if (!file) throw new AppError('File not found.', 404, 'NOT_FOUND');
  if (user.role === 'patient' && file.patient_id !== user.id) throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  const filePath = path.join(config.uploadDir, file.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  run('DELETE FROM uploads WHERE id = ?', [file.id]);
  writeAudit({ actorType: user.role, actorUserId: user.id, actorName: user.fullName, targetPatientId: file.patient_id, action: 'file.deleted', resource: 'uploads', resourceId: file.id });
  res.json({ ok: true });
}));
