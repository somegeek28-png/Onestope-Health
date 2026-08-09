import { all, one } from '../db/connection.js';

export type RecordType =
  | 'consultation'
  | 'medication'
  | 'prescription'
  | 'vaccination'
  | 'surgery'
  | 'lab_report'
  | 'hospitalization'
  | 'allergy'
  | 'chronic_condition'
  | 'dispensing';

export interface TimelineEntry {
  id: string;
  type: RecordType;
  title: string;
  date: string;
  provider?: string;
  severity?: string;
  status?: string;
  detail: string;
}

export function getTimeline(patientId: string, filter?: string, query?: string): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  for (const c of all<any>('SELECT * FROM consultations WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: c.id, type: 'consultation', title: c.reason || 'Consultation', date: c.date,
      provider: c.provider_name || c.hospital_name, status: 'completed',
      detail: c.diagnosis ? `Diagnosis: ${c.diagnosis}` : (c.notes || ''),
    });
  }
  for (const m of all<any>('SELECT * FROM medications WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: m.id, type: 'medication', title: m.name, date: m.start_date,
      provider: m.prescribed_by, status: m.status,
      detail: `${m.dosage || ''} ${m.frequency || ''}`.trim(),
    });
  }
  for (const p of all<any>('SELECT * FROM prescriptions WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: p.id, type: 'prescription', title: `Prescription ${p.prescription_no}`, date: p.issued_at,
      provider: p.doctor_name, status: p.status, detail: p.diagnosis || '',
    });
  }
  for (const v of all<any>('SELECT * FROM vaccinations WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: v.id, type: 'vaccination', title: v.vaccine_name, date: v.date,
      provider: v.organization || v.administered_by, status: `Dose ${v.dose_number}`,
      detail: v.batch ? `Batch: ${v.batch}` : '',
    });
  }
  for (const s of all<any>('SELECT * FROM surgeries WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: s.id, type: 'surgery', title: s.procedure_name, date: s.date,
      provider: s.hospital, status: s.status, detail: s.surgeon ? `Surgeon: ${s.surgeon}` : '',
    });
  }
  for (const l of all<any>('SELECT * FROM lab_reports WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: l.id, type: 'lab_report', title: l.test_name, date: l.date,
      provider: l.performed_by, status: l.result_status,
      detail: l.summary || (l.result ? `Result: ${l.result}` : ''),
    });
  }
  for (const h of all<any>('SELECT * FROM hospitalizations WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: h.id, type: 'hospitalization', title: `Hospitalization - ${h.hospital}`, date: h.admission_date,
      provider: h.hospital, status: h.status, detail: h.reason || '',
    });
  }
  for (const a of all<any>('SELECT * FROM allergies WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: a.id, type: 'allergy', title: `Allergy: ${a.allergen}`, date: '',
      severity: a.severity, status: a.status, detail: a.reaction || '',
    });
  }
  for (const cc of all<any>('SELECT * FROM chronic_conditions WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: cc.id, type: 'chronic_condition', title: cc.condition_name, date: cc.diagnosed_date,
      status: cc.status, detail: cc.icd_code ? `ICD: ${cc.icd_code}` : '',
    });
  }
  for (const d of all<any>('SELECT * FROM medication_dispensing WHERE patient_id = ?', [patientId])) {
    entries.push({
      id: d.id, type: 'dispensing', title: `Dispensed: ${d.medicine_name}`, date: d.dispensed_at,
      provider: d.pharmacy_name, status: d.status, detail: d.quantity ? `Qty: ${d.quantity}` : '',
    });
  }

  let result = entries.filter((e) => e.date || e.type === 'allergy' || e.type === 'chronic_condition');

  if (filter && filter !== 'all') {
    result = result.filter((e) => e.type === filter);
  }
  if (query && query.trim()) {
    const q = query.toLowerCase();
    result = result.filter((e) => (e.title + ' ' + e.detail + ' ' + (e.provider || '')).toLowerCase().includes(q));
  }
  return result.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getPatientProfileSummary(patientId: string) {
  const user = one<any>(
    `SELECT id, full_name, dob, gender, mobile, email, blood_group, address,
            emergency_name, emergency_phone, health_id, photo_url, id_status
     FROM users WHERE id = ?`,
    [patientId]
  );
  if (!user) return null;

  return {
    ...user,
    activeMedications: all<any>('SELECT name, dosage, frequency, route, start_date, end_date, status FROM medications WHERE patient_id = ? AND status = \'active\' ORDER BY start_date DESC', [patientId]),
    currentMedications: all<any>('SELECT name, dosage, frequency, route, start_date, end_date FROM medications WHERE patient_id = ? AND status = \'active\' ORDER BY start_date DESC', [patientId]),
    allergies: all<any>('SELECT allergen, reaction, severity FROM allergies WHERE patient_id = ? AND status = \'active\'', [patientId]),
    chronicConditions: all<any>('SELECT condition_name, icd_code, diagnosed_date, status FROM chronic_conditions WHERE patient_id = ?', [patientId]),
  };
}

export function summarizeMedicalHistory(patientId: string): string {
  const counts = {
    consultations: all<any>('SELECT COUNT(*) as c FROM consultations WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    medications: all<any>('SELECT COUNT(*) as c FROM medications WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    activeMedications: all<any>('SELECT COUNT(*) as c FROM medications WHERE patient_id = ? AND status = \'active\'', [patientId])[0]?.c ?? 0,
    prescriptions: all<any>('SELECT COUNT(*) as c FROM prescriptions WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    vaccinations: all<any>('SELECT COUNT(*) as c FROM vaccinations WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    surgeries: all<any>('SELECT COUNT(*) as c FROM surgeries WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    labReports: all<any>('SELECT COUNT(*) as c FROM lab_reports WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    hospitalizations: all<any>('SELECT COUNT(*) as c FROM hospitalizations WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    allergies: all<any>('SELECT COUNT(*) as c FROM allergies WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    chronicConditions: all<any>('SELECT COUNT(*) as c FROM chronic_conditions WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
    dispensings: all<any>('SELECT COUNT(*) as c FROM medication_dispensing WHERE patient_id = ?', [patientId])[0]?.c ?? 0,
  };
  return JSON.stringify(counts);
}
