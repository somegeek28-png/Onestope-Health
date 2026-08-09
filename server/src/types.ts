export type Role = 'patient' | 'doctor' | 'pharmacist' | 'admin';

export interface AuthUser {
  id: string;
  role: Role;
  fullName: string;
  mobile: string;
  healthId?: string | null;
  status: string;
  [key: string]: unknown;
}

export interface AuthenticatedRequest {
  user?: AuthUser;
}
