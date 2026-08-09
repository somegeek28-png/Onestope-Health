import { all, one } from '../../db/connection.js';
import { getTimeline } from '../records.service.js';
import { listAuditForPatient } from '../audit.service.js';
import { hasActiveConsent } from '../../middleware/consent.guard.js';
import { AppError } from '../../utils/errors.js';

export interface AiContext {
  userId: string;
  role: 'patient' | 'doctor' | 'pharmacist' | 'admin';
  patientId: string;
  actorName: string;
}

/**
 * Authorization gate for every AI data tool. The AI may NEVER read data it is
 * not authorized to see:
 * - a patient may query their own records
 * - a doctor/pharmacist must hold active consent for the patient
 * - admins have no patient data access through the AI
 */
function assertAuthorized(ctx: AiContext): void {
  if (ctx.role === 'patient') {
    if (ctx.patientId !== ctx.userId) throw new AppError('Unauthorized: you may only query your own records.', 403, 'FORBIDDEN');
    return;
  }
  if (ctx.role === 'doctor' || ctx.role === 'pharmacist') {
    if (hasActiveConsent(ctx.userId, ctx.patientId, ctx.role)) return;
    throw new AppError('Unauthorized: no active consent from this patient for AI-assisted access.', 403, 'NO_CONSENT');
  }
  throw new AppError('Unauthorized role for patient data access.', 403, 'FORBIDDEN');
}

const fmt = (rows: unknown[]): string => JSON.stringify(rows);

export const aiTools = {
  getPatientProfile: {
    description: 'Get basic demographic profile of the patient (name, DOB, blood group, health id).',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const u = one<any>('SELECT full_name, dob, gender, blood_group, mobile, email, address, health_id, id_status FROM users WHERE id = ?', [ctx.patientId]);
      return u ? fmt([{ name: u.full_name, dob: u.dob, gender: u.gender, bloodGroup: u.blood_group, healthId: u.health_id, status: u.id_status }]) : 'No profile found.';
    },
  },

  getMedicalHistory: {
    description: 'Summarize the patient\u2019s complete medical history including consultations, medications, lab reports, surgeries and hospitalizations.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      return fmt(getTimeline(ctx.patientId, 'all', '').slice(0, 60));
    },
  },

  getCurrentMedications: {
    description: 'List the medicines the patient is currently taking (active medications).',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>("SELECT name, dosage, frequency, route, prescribed_by, start_date, end_date FROM medications WHERE patient_id = ? AND status = 'active' ORDER BY start_date DESC", [ctx.patientId]);
      return fmt(rows);
    },
  },

  getPrescriptions: {
    description: 'List prescriptions issued to the patient with medicines, status and dates.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT prescription_no, doctor_name, issued_at, valid_until, diagnosis, status FROM prescriptions WHERE patient_id = ? ORDER BY issued_at DESC', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getVaccinations: {
    description: 'List vaccinations the patient has received.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT vaccine_name, dose_number, date, administered_by, organization, batch FROM vaccinations WHERE patient_id = ? ORDER BY date', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getSurgeries: {
    description: 'List surgeries performed on the patient.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT procedure_name, date, surgeon, hospital, status FROM surgeries WHERE patient_id = ? ORDER BY date DESC', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getLabReports: {
    description: 'List lab test reports for the patient with results and status.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT test_name, category, date, performed_by, result, normal_range, summary, result_status FROM lab_reports WHERE patient_id = ? ORDER BY date DESC', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getAllergies: {
    description: 'List the patient\u2019s allergies and reactions.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT allergen, reaction, severity, status FROM allergies WHERE patient_id = ?', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getDoctorVisits: {
    description: 'List past consultations / doctor visits with reasons and diagnoses.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = all<any>('SELECT date, reason, symptoms, diagnosis, notes, provider_name, hospital_name FROM consultations WHERE patient_id = ? ORDER BY date DESC', [ctx.patientId]);
      return fmt(rows);
    },
  },

  getEmergencyProfile: {
    description: 'Get emergency contact and critical health information (blood group, allergies, active medications, chronic conditions).',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const u = one<any>('SELECT full_name, blood_group, emergency_name, emergency_phone FROM users WHERE id = ?', [ctx.patientId]);
      const allergies = all<any>('SELECT allergen, reaction, severity FROM allergies WHERE patient_id = ? AND status = \'active\'', [ctx.patientId]);
      const meds = all<any>('SELECT name, dosage, frequency FROM medications WHERE patient_id = ? AND status = \'active\'', [ctx.patientId]);
      const chronic = all<any>('SELECT condition_name FROM chronic_conditions WHERE patient_id = ?', [ctx.patientId]);
      return fmt([{ ...u, allergies, activeMedications: meds, chronicConditions: chronic }]);
    },
  },

  getAccessHistory: {
    description: 'Who has accessed this patient\u2019s records (audit trail).',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      assertAuthorized(ctx);
      const rows = listAuditForPatient(ctx.patientId, 25);
      return fmt(
        rows.map((r: any) => ({
          name: r.actor_name || r.actor_type || 'system',
          detail: r.action,
          date: r.created_at,
        }))
      );
    },
  },

  checkPatientConsent: {
    description: 'Check whether the requesting professional has active consent for the patient.',
    parameters: { type: 'object', properties: {}, required: [] },
    handler: (ctx: AiContext) => {
      if (ctx.role === 'patient') return fmt([{ self: true, consent: 'self' }]);
      const ok = hasActiveConsent(ctx.userId, ctx.patientId, ctx.role);
      return fmt([{ hasActiveConsent: ok }]);
    },
  },

  verifyHealthId: {
    description: 'Verify a Health ID exists and return its basic identity status.',
    parameters: {
      type: 'object',
      properties: { healthId: { type: 'string', description: 'The OSH-IND-XXXXXXXX health id to verify' } },
      required: ['healthId'],
    },
    handler: (ctx: AiContext, args: { healthId?: string }) => {
      const u = one<any>('SELECT full_name, health_id, blood_group, id_status FROM users WHERE health_id = ?', [args.healthId]);
      return u ? fmt([{ verified: true, name: u.full_name, healthId: u.health_id, bloodGroup: u.blood_group, status: u.id_status }])
               : 'No patient found with this Health ID.';
    },
  },

  findDoctors: {
    description: 'Find doctors by specialty, city, hospital or name.',
    parameters: {
      type: 'object',
      properties: {
        specialty: { type: 'string', description: 'e.g. Cardiology, Dermatology, General Physician' },
        city: { type: 'string' },
        hospital: { type: 'string' },
      },
      required: [],
    },
    handler: (_ctx: AiContext, args: { specialty?: string; city?: string; hospital?: string }) => {
      const rows = all<any>(
        `SELECT u.full_name as name, d.specialty, d.organization, u.mobile, u.email, u.address
         FROM doctors d JOIN users u ON u.id = d.user_id
         WHERE d.status = 'verified'
           AND (? IS NULL OR d.specialty LIKE '%' || ? || '%')
           AND (? IS NULL OR u.address LIKE '%' || ? || '%')
           AND (? IS NULL OR d.organization LIKE '%' || ? || '%')`,
        [args.specialty ?? null, args.specialty ?? null, args.city ?? null, args.city ?? null, args.hospital ?? null, args.hospital ?? null]
      );
      return fmt(rows);
    },
  },
} as Record<string, { description: string; parameters: { type: string; properties: Record<string, unknown>; required: string[] }; handler: (ctx: AiContext, args?: Record<string, unknown>) => string }>;

export function listAiTools() {
  return Object.entries(aiTools).map(([name, t]) => ({
    type: 'function' as const,
    function: {
      name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

export function executeTool(name: string, ctx: AiContext, args: Record<string, unknown> = {}): string {
  const tool = aiTools[name];
  if (!tool) throw new AppError(`Unknown AI tool: ${name}`, 400, 'AI_TOOL_UNKNOWN');
  return tool.handler(ctx, args);
}
