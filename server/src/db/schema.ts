import { db } from './connection.js';

/**
 * ONESTOP HEALTH relational schema.
 * Maps 1:1 to a PostgreSQL schema if deployed on Supabase/Postgres.
 * SQLite is used for the hackathon prototype (zero external service).
 */

export function migrate(): void {
  db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK(role IN ('patient','doctor','pharmacist','admin')),
    full_name TEXT NOT NULL,
    dob TEXT,
    gender TEXT,
    mobile TEXT UNIQUE NOT NULL,
    email TEXT,
    password_hash TEXT NOT NULL,
    blood_group TEXT,
    emergency_name TEXT,
    emergency_phone TEXT,
    address TEXT,
    photo_url TEXT,
    health_id TEXT UNIQUE,
    id_status TEXT DEFAULT 'pending' CHECK(id_status IN ('pending','active','blocked')),
    status TEXT DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS identity_verifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    requested_health_id TEXT,
    identity_ref TEXT,
    aadhaar_masked TEXT,
    method TEXT DEFAULT 'simulated',
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')),
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    mobile TEXT NOT NULL,
    purpose TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER DEFAULT 0,
    used INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS doctors (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    license_number TEXT UNIQUE NOT NULL,
    specialty TEXT NOT NULL,
    organization TEXT,
    contact TEXT,
    documents TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected','suspended')),
    verification_notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pharmacists (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    pharmacy_license TEXT UNIQUE NOT NULL,
    pharmacy_name TEXT NOT NULL,
    organization TEXT,
    contact TEXT,
    documents TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected','suspended')),
    verification_notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hospitals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'hospital' CHECK(type IN ('hospital','clinic')),
    city TEXT,
    address TEXT,
    phone TEXT,
    verified INTEGER DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    doctor_user_id TEXT REFERENCES users(id),
    date TEXT NOT NULL,
    reason TEXT,
    symptoms TEXT,
    diagnosis TEXT,
    notes TEXT,
    provider_name TEXT,
    hospital_name TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    dosage TEXT,
    frequency TEXT,
    route TEXT,
    prescribed_by TEXT,
    start_date TEXT,
    end_date TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','discontinued')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id TEXT PRIMARY KEY,
    prescription_no TEXT UNIQUE NOT NULL,
    patient_id TEXT NOT NULL REFERENCES users(id),
    doctor_user_id TEXT REFERENCES users(id),
    doctor_name TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    valid_until TEXT,
    diagnosis TEXT,
    items TEXT NOT NULL,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','dispensed','expired','revoked')),
    source TEXT DEFAULT 'doctor' CHECK(source IN ('doctor','upload')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS vaccinations (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    vaccine_name TEXT NOT NULL,
    dose_number INTEGER DEFAULT 1,
    date TEXT NOT NULL,
    administered_by TEXT,
    organization TEXT,
    batch TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS surgeries (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    procedure_name TEXT NOT NULL,
    date TEXT NOT NULL,
    surgeon TEXT,
    hospital TEXT,
    status TEXT DEFAULT 'completed' CHECK(status IN ('scheduled','completed')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS lab_reports (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    test_name TEXT NOT NULL,
    category TEXT DEFAULT 'blood' CHECK(category IN ('blood','urine','imaging','other')),
    date TEXT NOT NULL,
    performed_by TEXT,
    result TEXT,
    normal_range TEXT,
    summary TEXT,
    result_status TEXT DEFAULT 'normal' CHECK(result_status IN ('normal','abnormal','critical')),
    file_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hospitalizations (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    hospital TEXT,
    admission_date TEXT,
    discharge_date TEXT,
    reason TEXT,
    discharge_summary TEXT,
    status TEXT DEFAULT 'discharged' CHECK(status IN ('admitted','discharged')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS allergies (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    allergen TEXT NOT NULL,
    reaction TEXT,
    severity TEXT DEFAULT 'moderate' CHECK(severity IN ('mild','moderate','severe')),
    status TEXT DEFAULT 'active',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chronic_conditions (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    condition_name TEXT NOT NULL,
    icd_code TEXT,
    diagnosed_date TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','managed')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS consents (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    requester_type TEXT NOT NULL,
    requester_user_id TEXT,
    requester_name TEXT NOT NULL,
    organization TEXT,
    requested_records TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','denied','revoked','expired','ended')),
    duration_minutes INTEGER,
    granted_at TEXT,
    expires_at TEXT,
    scope TEXT,
    access_reason TEXT,
    is_emergency INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS consent_revocations (
    id TEXT PRIMARY KEY,
    consent_id TEXT NOT NULL REFERENCES consents(id),
    revoked_by TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_type TEXT NOT NULL,
    actor_user_id TEXT,
    actor_name TEXT,
    target_patient_id TEXT,
    action TEXT NOT NULL,
    resource TEXT,
    resource_id TEXT,
    detail TEXT,
    ip TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    body TEXT,
    type TEXT DEFAULT 'system' CHECK(type IN ('consent','prescription','record','appointment','system','security')),
    read INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    doctor_user_id TEXT REFERENCES users(id),
    date TEXT,
    time TEXT,
    reason TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','confirmed','completed','cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS medication_dispensing (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    prescription_id TEXT REFERENCES prescriptions(id),
    pharmacy_user_id TEXT REFERENCES users(id),
    pharmacy_name TEXT,
    pharmacist_name TEXT,
    medicine_name TEXT NOT NULL,
    quantity TEXT,
    dose_instructions TEXT,
    dispensed_at TEXT NOT NULL DEFAULT (datetime('now')),
    status TEXT DEFAULT 'dispensed' CHECK(status IN ('dispensed','partial'))
  );

  CREATE TABLE IF NOT EXISTS uploads (
    id TEXT PRIMARY KEY,
    owner_id TEXT,
    patient_id TEXT NOT NULL REFERENCES users(id),
    category TEXT DEFAULT 'other' CHECK(category IN ('lab','prescription','discharge','other')),
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime TEXT,
    size INTEGER,
    uploader_type TEXT,
    uploader_name TEXT,
    organization TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS qr_tokens (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES users(id),
    token_hash TEXT NOT NULL,
    purpose TEXT DEFAULT 'verify' CHECK(purpose IN ('verify','temp-access','consent')),
    expires_at TEXT,
    used INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  CREATE INDEX IF NOT EXISTS idx_records_patient ON consultations(patient_id);
  CREATE INDEX IF NOT EXISTS idx_meds_patient ON medications(patient_id);
  CREATE INDEX IF NOT EXISTS idx_rx_patient ON prescriptions(patient_id);
  CREATE INDEX IF NOT EXISTS idx_vax_patient ON vaccinations(patient_id);
  CREATE INDEX IF NOT EXISTS idx_surg_patient ON surgeries(patient_id);
  CREATE INDEX IF NOT EXISTS idx_lab_patient ON lab_reports(patient_id);
  CREATE INDEX IF NOT EXISTS idx_hosp_patient ON hospitalizations(patient_id);
  CREATE INDEX IF NOT EXISTS idx_alg_patient ON allergies(patient_id);
  CREATE INDEX IF NOT EXISTS idx_cc_patient ON chronic_conditions(patient_id);
  CREATE INDEX IF NOT EXISTS idx_consent_patient ON consents(patient_id);
  CREATE INDEX IF NOT EXISTS idx_audit_target ON audit_logs(target_patient_id);
  CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_dispensing_patient ON medication_dispensing(patient_id);
  `);
}

export function resetDb(): void {
  db.exec(`
  DROP TABLE IF EXISTS medication_dispensing;
  DROP TABLE IF EXISTS appointments;
  DROP TABLE IF EXISTS notifications;
  DROP TABLE IF EXISTS audit_logs;
  DROP TABLE IF EXISTS consent_revocations;
  DROP TABLE IF EXISTS consents;
  DROP TABLE IF EXISTS chronic_conditions;
  DROP TABLE IF EXISTS allergies;
  DROP TABLE IF EXISTS hospitalizations;
  DROP TABLE IF EXISTS lab_reports;
  DROP TABLE IF EXISTS surgeries;
  DROP TABLE IF EXISTS vaccinations;
  DROP TABLE IF EXISTS prescriptions;
  DROP TABLE IF EXISTS medications;
  DROP TABLE IF EXISTS consultations;
  DROP TABLE IF EXISTS hospitals;
  DROP TABLE IF EXISTS pharmacists;
  DROP TABLE IF EXISTS doctors;
  DROP TABLE IF EXISTS otp_codes;
  DROP TABLE IF EXISTS identity_verifications;
  DROP TABLE IF EXISTS uploads;
  DROP TABLE IF EXISTS qr_tokens;
  DROP TABLE IF EXISTS users;
  `);
}
