import { nanoid } from 'nanoid';

export function newId(prefix = 'id'): string {
  return `${prefix}_${nanoid(16)}`;
}

/**
 * Generate a unique, non-sequential Health ID like OSH-IND-XXXXXXXX
 * X is a base32 character, excluding ambiguous chars (0/O/1/I/L).
 */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateHealthId(): string {
  const chars: string[] = [];
  for (let i = 0; i < 8; i++) {
    chars.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
  }
  return `OSH-IND-${chars.join('')}`;
}

export function generatePrescriptionNo(): string {
  return `PX-${Date.now().toString(36).toUpperCase()}${nanoid(4).toUpperCase()}`;
}

export function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function generateConsentToken(): string {
  return `CNST-${nanoid(12).toUpperCase()}`;
}
