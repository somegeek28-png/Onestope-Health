import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/handlers.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimit.js';
import {
  createPatient,
  createProfessional,
  authenticate,
  markOtpVerified,
  hasVerifiedRegistration,
  getUserProfile,
} from '../services/auth.service.js';
import { sendOtp, verifyOtp } from '../services/otp.service.js';
import { signToken, authRequired } from '../middleware/auth.js';
import { one, run } from '../db/connection.js';
import { AppError } from '../utils/errors.js';
import { simulateIdentityVerification, assignHealthId } from '../services/healthId.service.js';
import { writeAudit } from '../services/audit.service.js';
import { notify } from '../services/notification.service.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2, 'Full name is required.'),
      dob: z.string().optional().or(z.literal('')),
      gender: z.string().optional().or(z.literal('')),
      mobile: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
      email: z.string().email('Enter a valid email.').optional().or(z.literal('')),
      password: z.string().min(6, 'Password must be at least 6 characters.'),
      bloodGroup: z.string().optional().or(z.literal('')),
      emergencyName: z.string().optional().or(z.literal('')),
      emergencyPhone: z.string().optional().or(z.literal('')),
      address: z.string().optional().or(z.literal('')),
    });
    const body = schema.parse(req.body);
    const result = createPatient(body);
    writeAudit({ actorType: 'system', actorName: body.fullName, action: 'patient.register', detail: { mobile: body.mobile } });
    res.status(201).json({ ok: true, userId: result.userId, debugOtp: result.debugOtp });
  })
);

authRouter.post(
  '/register-professional',
  authLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      role: z.enum(['doctor', 'pharmacist']),
      fullName: z.string().min(2, 'Full name is required.'),
      mobile: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
      email: z.string().email().optional().or(z.literal('')),
      password: z.string().min(6, 'Password must be at least 6 characters.'),
      licenseNumber: z.string().min(3, 'License number is required.'),
      specialty: z.string().optional().or(z.literal('')),
      organization: z.string().optional().or(z.literal('')),
      pharmacyName: z.string().optional().or(z.literal('')),
      contact: z.string().optional().or(z.literal('')),
      city: z.string().optional().or(z.literal('')),
    });
    const body = schema.parse(req.body);
    const result = createProfessional(body);
    writeAudit({
      actorType: 'system',
      actorName: body.fullName,
      action: `${body.role}.register`,
      detail: { license: body.licenseNumber },
    });
    res.status(201).json({ ok: true, userId: result.userId, debugOtp: result.debugOtp });
  })
);

authRouter.post(
  '/request-otp',
  otpLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({ mobile: z.string().regex(/^\d{10}$/), purpose: z.string() });
    const { mobile, purpose } = schema.parse(req.body);
    const user = one<{ id: string }>('SELECT id FROM users WHERE mobile = ?', [mobile]);
    const { otp } = sendOtp(mobile, purpose, user?.id ?? null);
    res.json({ ok: true, debugOtp: otp });
  })
);

authRouter.post(
  '/verify-otp',
  otpLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      mobile: z.string().regex(/^\d{10}$/),
      purpose: z.enum(['register', 'login', 'reset', 'identity']),
      otp: z.string().length(6, 'OTP must be 6 digits.'),
    });
    const { mobile, purpose, otp } = schema.parse(req.body);
    verifyOtp(mobile, purpose, otp);
    if (purpose === 'register') markOtpVerified(mobile);
    res.json({ ok: true });
  })
);

authRouter.post(
  '/identity/verify',
  authLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      userId: z.string(),
      identityNumber: z.string().min(10, 'Enter a valid identity number.'),
    });
    const { userId, identityNumber } = schema.parse(req.body);

    const user = one<{ id: string; full_name: string; mobile: string; health_id: string | null }>(
      'SELECT id, full_name, mobile, health_id FROM users WHERE id = ? AND role = \'patient\'',
      [userId]
    );
    if (!user) throw new AppError('Patient account not found.', 404, 'NOT_FOUND');
    if (user.health_id) throw new AppError('This account already has a Health ID.', 409, 'ALREADY_HAS_ID');
    if (!hasVerifiedRegistration(user.mobile)) {
      throw new AppError('Please verify your mobile OTP before identity verification.', 400, 'OTP_REQUIRED');
    }

    const requested = req.body.requestedHealthId ?? undefined;
    const { masked, refToken } = simulateIdentityVerification(userId, identityNumber, requested, user.full_name);
    const healthId = assignHealthId(userId);

    writeAudit({
      actorType: 'patient',
      actorUserId: userId,
      actorName: user.full_name,
      action: 'health_id.issued',
      resource: 'users',
      resourceId: userId,
      detail: { healthId, method: 'simulated' },
    });
    notify(userId, 'Health ID issued', `Your ONESTOP Health ID ${healthId} has been created successfully.`, 'system');

    res.status(201).json({ ok: true, healthId, masked, refToken });
  })
);

authRouter.post(
  '/login',
  authLimiter(),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      mobile: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
      password: z.string().min(1, 'Password is required.'),
    });
    const { mobile, password } = schema.parse(req.body);
    const userId = authenticate(mobile, password);
    const profile = getUserProfile(userId);
    if (!profile) throw new AppError('Account not found.', 404, 'NOT_FOUND');
    const token = signToken({ id: userId, role: profile.role as string, full_name: profile.fullName as string, mobile, health_id: (profile.healthId as string) ?? null, status: profile.status as string });
    writeAudit({ actorType: profile.role as string, actorUserId: userId, actorName: profile.fullName as string, action: 'auth.login' });
    res.json({ ok: true, token, user: profile });
  })
);

authRouter.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const user = (req as any).user;
    const profile = getUserProfile(user.id);
    if (!profile) throw new AppError('Account not found.', 404, 'NOT_FOUND');
    const token = signToken({ id: user.id, role: profile.role as string, full_name: profile.fullName as string, mobile: user.mobile, health_id: (profile.healthId as string) ?? null, status: profile.status as string });
    res.json({ ok: true, token, user: profile });
  })
);
