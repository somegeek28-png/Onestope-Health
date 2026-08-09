import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { runAi, AiMessage } from '../services/ai/engine.js';
import { listAiTools } from '../services/ai/tools.js';
import { hasActiveConsent } from '../middleware/consent.guard.js';
import { one } from '../db/connection.js';

export const aiRouter = Router();
aiRouter.use(authRequired);

aiRouter.get('/capabilities', asyncHandler(async (req, res) => {
  res.json({ ok: true, tools: listAiTools().map((t) => ({ name: t.function.name, description: t.function.description })) });
}));

aiRouter.post('/chat', asyncHandler(async (req, res) => {
  const schema = z.object({
    messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1) })).min(1),
    patientId: z.string().optional(),
  });
  const body = schema.parse(req.body);
  const user = (req as any).user;

  // Server-side patient resolution:
  let patientId: string;
  if (user.role === 'patient') {
    patientId = user.id;
  } else if (user.role === 'doctor' || user.role === 'pharmacist') {
    const target = body.patientId;
    if (!target) throw new AppError('A patient must be selected for AI assistance.', 400, 'PATIENT_ID_REQUIRED');
    if (!hasActiveConsent(user.id, target, user.role)) {
      throw new AppError('AI access requires active patient consent.', 403, 'NO_CONSENT');
    }
    patientId = target;
  } else {
    throw new AppError('AI patient-data access is not available for this role.', 403, 'FORBIDDEN');
  }

  const messages: AiMessage[] = body.messages.map((m) => ({ role: m.role, content: m.content }));
  const result = await runAi(
    { userId: user.id, role: user.role, patientId, actorName: user.fullName },
    messages
  );
  res.json({ ok: true, reply: result.reply, toolsUsed: result.toolsUsed });
}));

aiRouter.get('/doctor-context', asyncHandler(async (req, res) => {
  const user = (req as any).user;
  if (user.role !== 'doctor' && user.role !== 'pharmacist') {
    throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  }
  const patientId = req.query.patientId as string;
  if (!patientId) throw new AppError('Patient required.', 400, 'PATIENT_ID_REQUIRED');
  const u = one<any>('SELECT full_name, health_id, blood_group FROM users WHERE id = ?', [patientId]);
  res.json({ ok: true, patient: u });
}));
