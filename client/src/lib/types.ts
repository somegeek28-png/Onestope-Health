export type Role = 'patient' | 'doctor' | 'pharmacist' | 'admin';

export interface UserProfile {
  id: string;
  role: Role;
  fullName: string;
  dob?: string;
  gender?: string;
  mobile: string;
  email?: string;
  bloodGroup?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  address?: string;
  photoUrl?: string;
  healthId?: string | null;
  idStatus?: string;
  status?: string;
  createdAt?: string;
  licenseNumber?: string;
  specialty?: string;
  organization?: string;
  contact?: string;
  professionalStatus?: string;
  verificationNotes?: string;
  pharmacyLicense?: string;
  pharmacyName?: string;
  documents?: string[];
  activeMedications?: number;
}

export interface TimelineEntry {
  id: string;
  type: string;
  title: string;
  date: string;
  provider?: string;
  severity?: string;
  status?: string;
  detail: string;
}

export interface Consent {
  id: string;
  patient_id?: string;
  requester_type: string;
  requester_user_id?: string;
  requester_name: string;
  organization?: string;
  requested_records: string[];
  status: 'pending' | 'approved' | 'denied' | 'revoked' | 'expired' | 'ended';
  duration_minutes?: number;
  granted_at?: string;
  expires_at?: string;
  scope?: string;
  access_reason?: string;
  is_emergency?: number;
  created_at: string;
  patient_name?: string;
  health_id?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body?: string;
  type: string;
  read: number;
  created_at: string;
}

export interface ApiError {
  code?: string;
  message: string;
}
