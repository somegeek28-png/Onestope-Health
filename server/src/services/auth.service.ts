import bcrypt from 'bcryptjs';
import { run, one, all } from '../db/connection.js';
import { newId } from '../utils/id.js';
import { AppError } from '../utils/errors.js';
import { isValidMobile } from '../utils/mask.js';
import { sendOtp } from './otp.service.js';
import { writeAudit } from './audit.service.js';

export interface RegisterPatientInput {
  fullName: string;
  dob?: string;
  gender?: string;
  mobile: string;
  email?: string;
  password: string;
  bloodGroup?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  address?: string;
}

export function createPatient(input: RegisterPatientInput): { userId: string; debugOtp: string } {
  if (!isValidMobile(input.mobile)) {
    throw new AppError('Enter a valid 10-digit Indian mobile number.', 422, 'INVALID_MOBILE');
  }
  const existing = one<{ id: string }>('SELECT id FROM users WHERE mobile = ?', [input.mobile]);
  if (existing) {
    throw new AppError(
      'This mobile number is already registered. You can only have ONE Health ID. Try signing in.',
      409,
      'DUPLICATE_MOBILE'
    );
  }
  if (input.password.length < 6) {
    throw new AppError('Password must be at least 6 characters.', 422, 'WEAK_PASSWORD');
  }
  const passwordHash = bcrypt.hashSync(input.password, 10);
  const userId = newId('usr');
  run(
    `INSERT INTO users (id, role, full_name, dob, gender, mobile, email, password_hash, blood_group,
                        emergency_name, emergency_phone, address, id_status)
     VALUES (?, 'patient', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      userId,
      input.fullName,
      input.dob || null,
      input.gender || null,
      input.mobile,
      input.email || null,
      passwordHash,
      input.bloodGroup || null,
      input.emergencyName || null,
      input.emergencyPhone || null,
      input.address || null,
    ]
  );
  const { otp } = sendOtp(input.mobile, 'register', userId);
  return { userId, debugOtp: otp };
}

export interface RegisterProfessionalInput {
  role: 'doctor' | 'pharmacist';
  fullName: string;
  mobile: string;
  email?: string;
  password: string;
  licenseNumber: string;
  specialty?: string;
  organization?: string;
  pharmacyName?: string;
  contact?: string;
  city?: string;
}

export function createProfessional(input: RegisterProfessionalInput): { userId: string; debugOtp: string } {
  const existing = one<{ id: string }>('SELECT id FROM users WHERE mobile = ?', [input.mobile]);
  if (existing) throw new AppError('This mobile number is already registered. Try signing in.', 409, 'DUPLICATE_MOBILE');
  const passwordHash = bcrypt.hashSync(input.password, 10);
  const userId = newId('usr');

  run(
    `INSERT INTO users (id, role, full_name, mobile, email, password_hash, address, id_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [userId, input.role, input.fullName, input.mobile, input.email || null, passwordHash, input.city || null]
  );

  if (input.role === 'doctor') {
    run(
      `INSERT INTO doctors (user_id, license_number, specialty, organization, contact, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [userId, input.licenseNumber, input.specialty || 'General Physician', input.organization || null, input.contact || null]
    );
  } else {
    run(
      `INSERT INTO pharmacists (user_id, pharmacy_license, pharmacy_name, organization, contact, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [userId, input.licenseNumber, input.pharmacyName || 'Community Pharmacy', input.organization || null, input.contact || null]
    );
  }

  const { otp } = sendOtp(input.mobile, 'register', userId);
  return { userId, debugOtp: otp };
}

export function authenticate(mobile: string, password: string) {
  const user = one<{ id: string; password_hash: string; status: string }>('SELECT id, password_hash, status FROM users WHERE mobile = ?', [mobile]);
  if (!user) throw new AppError('No account found with this mobile number.', 404, 'ACCOUNT_NOT_FOUND');
  if (user.status === 'suspended') throw new AppError('This account has been suspended.', 403, 'SUSPENDED');
  if (!bcrypt.compareSync(password, user.password_hash)) {
    throw new AppError('Incorrect password. Please try again.', 401, 'WRONG_PASSWORD');
  }
  return user.id;
}

export function markOtpVerified(mobile: string): void {
  run("UPDATE otp_codes SET used = 1 WHERE mobile = ? AND purpose = 'register'", [mobile]);
}

export function hasVerifiedRegistration(mobile: string): boolean {
  const row = one<{ c: number }>(
    "SELECT COUNT(*) as c FROM otp_codes WHERE mobile = ? AND purpose = 'register' AND used = 1",
    [mobile]
  );
  return (row?.c ?? 0) > 0;
}

export function getUserProfile(userId: string) {
  const user = one<any>('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) return null;

  const profile: Record<string, unknown> = {
    id: user.id,
    role: user.role,
    fullName: user.full_name,
    dob: user.dob,
    gender: user.gender,
    mobile: user.mobile,
    email: user.email,
    bloodGroup: user.blood_group,
    emergencyName: user.emergency_name,
    emergencyPhone: user.emergency_phone,
    address: user.address,
    photoUrl: user.photo_url,
    healthId: user.health_id,
    idStatus: user.id_status,
    status: user.status,
    createdAt: user.created_at,
  };

  if (user.role === 'doctor') {
    const d = one<any>('SELECT * FROM doctors WHERE user_id = ?', [userId]);
    if (d) {
      profile.licenseNumber = d.license_number;
      profile.specialty = d.specialty;
      profile.organization = d.organization;
      profile.contact = d.contact;
      profile.professionalStatus = d.status;
      profile.verificationNotes = d.verification_notes;
      profile.documents = d.documents ? JSON.parse(d.documents) : [];
    }
  } else if (user.role === 'pharmacist') {
    const p = one<any>('SELECT * FROM pharmacists WHERE user_id = ?', [userId]);
    if (p) {
      profile.pharmacyLicense = p.pharmacy_license;
      profile.pharmacyName = p.pharmacy_name;
      profile.organization = p.organization;
      profile.contact = p.contact;
      profile.professionalStatus = p.status;
      profile.verificationNotes = p.verification_notes;
      profile.documents = p.documents ? JSON.parse(p.documents) : [];
    }
  } else if (user.role === 'patient') {
    profile.activeMedications = all<any>('SELECT COUNT(*) as c FROM medications WHERE patient_id = ? AND status = \'active\'', [userId])[0]?.c ?? 0;
    profile.notificationsUnread = all<any>('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND read = 0', [userId])[0]?.c ?? 0;
  }

  return profile;
}
