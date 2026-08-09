import bcrypt from 'bcryptjs';
import { db, run, one } from './connection.js';
import { migrate } from './schema.js';
import { newId } from '../utils/id.js';

migrate();

const PASSWORD = bcrypt.hashSync('demo123', 10);
const id = newId;

function userExists(mobile: string): boolean {
  return !!one<{ id: string }>('SELECT id FROM users WHERE mobile = ?', [mobile]);
}

function insertUser(input: {
  id: string; role: string; fullName: string; dob?: string; gender?: string; mobile: string; email?: string;
  bloodGroup?: string; emergencyName?: string; emergencyPhone?: string; address?: string; healthId?: string; idStatus?: string;
}) {
  run(
    `INSERT INTO users (id, role, full_name, dob, gender, mobile, email, password_hash, blood_group, emergency_name, emergency_phone, address, health_id, id_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.id, input.role, input.fullName, input.dob ?? null, input.gender ?? null, input.mobile, input.email ?? null, PASSWORD,
     input.bloodGroup ?? null, input.emergencyName ?? null, input.emergencyPhone ?? null, input.address ?? null,
     input.healthId ?? null, input.idStatus ?? (input.healthId ? 'active' : 'pending')]
  );
}

function seedPatient(id: string, name: string, dob: string, gender: string, mobile: string, email: string, bloodGroup: string, healthId: string, address: string, emergencyName: string, emergencyPhone: string) {
  if (userExists(mobile)) return;
  insertUser({
    id, role: 'patient', fullName: name, dob, gender, mobile, email, bloodGroup, address, emergencyName, emergencyPhone, healthId,
  });
}

function seedDoctor(userId: string, name: string, mobile: string, email: string, license: string, specialty: string, organization: string, city: string, status: string) {
  if (userExists(mobile)) return;
  insertUser({ id: userId, role: 'doctor', fullName: name, mobile, email, address: city });
  run('INSERT INTO doctors (user_id, license_number, specialty, organization, contact, status) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, license, specialty, organization, mobile, status]);
}

function seedPharmacist(userId: string, name: string, mobile: string, email: string, license: string, pharmacyName: string, organization: string, city: string, status: string) {
  if (userExists(mobile)) return;
  insertUser({ id: userId, role: 'pharmacist', fullName: name, mobile, email, address: city });
  run('INSERT INTO pharmacists (user_id, pharmacy_license, pharmacy_name, organization, contact, status) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, license, pharmacyName, organization, mobile, status]);
}

const P = {
  aarav: 'usr_p_aarav',
  ishita: 'usr_p_ishita',
  rohan: 'usr_p_rohan',
  priya: 'usr_p_priya',
  arjun: 'usr_p_arjun',
  sneha: 'usr_p_sneha',
};
const D = {
  meera: 'usr_d_meera',
  arvind: 'usr_d_arvind',
  kavita: 'usr_d_kavita',
  sunil: 'usr_d_sunil',
  farah: 'usr_d_farah',
  neha: 'usr_d_neha',
};
const PH = {
  rohan: 'usr_ph_rohan',
  anita: 'usr_ph_anita',
  vikram: 'usr_ph_vikram',
  preeti: 'usr_ph_preeti',
};

function seedAll() {
  // ---------- Admin ----------
  if (!userExists('9900000000')) {
    run(`INSERT INTO users (id, role, full_name, mobile, email, password_hash, id_status)
         VALUES ('usr_admin', 'admin', 'Health Admin', '9900000000', 'admin@onestop.health', ?, 'active')`, [PASSWORD]);
  }

  // ---------- Hospitals ----------
  const hospitals = [
    ['hsp_apollo', 'Apollo Medicity', 'hospital', 'Mumbai', '3, Apollo Road, Andheri East', '022-4411-2211'],
    ['hsp_fortis', 'Fortis Sunrise', 'hospital', 'Delhi', 'B-14, Sector 44, Noida', '011-4422-3344'],
    ['hsp_manipal', 'Manipal Health', 'hospital', 'Bengaluru', '98, Airport Road, Whitefield', '080-5533-4455'],
    ['hsp_citycare', 'City Care Clinic', 'clinic', 'Mumbai', '12, Linking Road, Bandra', '022-6644-5566'],
  ];
  for (const [hid, name, type, city, addr, phone] of hospitals) {
    run('INSERT OR IGNORE INTO hospitals (id, name, type, city, address, phone) VALUES (?, ?, ?, ?, ?, ?)', [hid, name, type, city, addr, phone]);
  }

  // ---------- Patients ----------
  seedPatient(P.aarav, 'Aarav Sharma', '1992-04-15', 'Male', '9910000001', 'aarav.sharma@example.in', 'O+', 'OSH-IND-A1B2C3D4', 'Mumbai, Maharashtra', 'Neha Sharma', '9876500001');
  seedPatient(P.ishita, 'Ishita Verma', '1988-09-02', 'Female', '9910000002', 'ishita.verma@example.in', 'B+', 'OSH-IND-E5F6G7H8', 'Delhi, Delhi', 'Rakesh Verma', '9876500002');
  seedPatient(P.rohan, 'Rohan Mehta', '2001-01-20', 'Male', '9910000003', 'rohan.mehta@example.in', 'A-', 'OSH-IND-J9K2L3M4', 'Bengaluru, Karnataka', 'Suresh Mehta', '9876500003');
  seedPatient(P.priya, 'Priya Singh', '1975-12-10', 'Female', '9910000004', 'priya.singh@example.in', 'AB+', 'OSH-IND-N5P6Q7R8', 'Delhi, Delhi', 'Ravi Singh', '9876500004');
  seedPatient(P.arjun, 'Arjun Kumar', '1960-03-05', 'Male', '9910000005', 'arjun.kumar@example.in', 'O-', 'OSH-IND-S9T2U3V4', 'Mumbai, Maharashtra', 'Sunita Kumar', '9876500005');
  seedPatient(P.sneha, 'Sneha Reddy', '2015-07-22', 'Female', '9910000006', 'sneha.reddy@example.in', 'B+', 'OSH-IND-W5X6Y7Z8', 'Hyderabad, Telangana', 'Anil Reddy', '9876500006');

  // ---------- Doctors ----------
  seedDoctor(D.meera, 'Dr. Meera Nair', '9920000001', 'meera.nair@example.in', 'MMC-2015-4481', 'Cardiology', 'Apollo Medicity', 'Mumbai', 'verified');
  seedDoctor(D.arvind, 'Dr. Arvind Patel', '9920000002', 'arvind.patel@example.in', 'DMC-2012-8872', 'Dermatology', 'City Care Clinic', 'Mumbai', 'verified');
  seedDoctor(D.kavita, 'Dr. Kavita Iyer', '9920000003', 'kavita.iyer@example.in', 'KMC-2018-2210', 'Pediatrics', 'Manipal Health', 'Bengaluru', 'verified');
  seedDoctor(D.sunil, 'Dr. Sunil Rao', '9920000004', 'sunil.rao@example.in', 'DMC-2010-3355', 'General Physician', 'Fortis Sunrise', 'Delhi', 'verified');
  seedDoctor(D.farah, 'Dr. Farah Khan', '9920000005', 'farah.khan@example.in', 'DMC-2016-7732', 'Orthopedics', 'Apollo Medicity', 'Mumbai', 'verified');
  seedDoctor(D.neha, 'Dr. Neha Gupta', '9920000006', 'neha.gupta@example.in', 'DMC-2024-9911', 'Endocrinology', 'Fortis Sunrise', 'Delhi', 'pending');

  // ---------- Pharmacists ----------
  seedPharmacist(PH.rohan, 'Rohan Gupta', '9930000001', 'rohan.gupta@example.in', 'MAH-PH-4471', 'City Care Pharmacy', 'City Care Pharmacy', 'Mumbai', 'verified');
  seedPharmacist(PH.anita, 'Anita Desai', '9930000002', 'anita.desai@example.in', 'DEL-PH-8890', 'Wellness Plus Pharmacy', 'Wellness Plus Pharmacy', 'Delhi', 'verified');
  seedPharmacist(PH.vikram, 'Vikram Joshi', '9930000003', 'vikram.joshi@example.in', 'KAR-PH-1123', 'MedEasy Pharmacy', 'MedEasy Pharmacy', 'Bengaluru', 'verified');
  seedPharmacist(PH.preeti, 'Preeti Nair', '9930000004', 'preeti.nair@example.in', 'MAH-PH-6654', 'Green Cross Pharma', 'Green Cross Pharma', 'Mumbai', 'pending');

  // ---------- Medical records for Aarav (main demo patient) ----------
  const inRec = (patientId: string) => {
    if ((one<{ c: number }>('SELECT COUNT(*) as c FROM medications WHERE patient_id = ?', [patientId])?.c ?? 0) > 0) return true;
    return false;
  };
  if (!inRec(P.aarav)) {
    // Allergies
    run('INSERT INTO allergies (id, patient_id, allergen, reaction, severity, status) VALUES (?, ?, ?, ?, ?, ?)', [id('alg'), P.aarav, 'Penicillin', 'Hives and swelling', 'severe', 'active']);
    run('INSERT INTO allergies (id, patient_id, allergen, reaction, severity, status) VALUES (?, ?, ?, ?, ?, ?)', [id('alg'), P.aarav, 'Peanuts', 'Itching, mild swelling', 'moderate', 'active']);
    // Chronic conditions
    run('INSERT INTO chronic_conditions (id, patient_id, condition_name, icd_code, diagnosed_date, status) VALUES (?, ?, ?, ?, ?, ?)', [id('cc'), P.aarav, 'Hypertension', 'I10', '2021-02-11', 'active']);
    run('INSERT INTO chronic_conditions (id, patient_id, condition_name, icd_code, diagnosed_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('cc'), P.aarav, 'Type 2 Diabetes', 'E11', '2021-02-11', 'active', 'Managed with oral medication']);
    // Current medications
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.aarav, 'Amlodipine', '5mg', 'Once daily (morning)', 'oral', 'Dr. Meera Nair', '2023-06-18', 'active']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.aarav, 'Metformin', '500mg', 'Twice daily with meals', 'oral', 'Dr. Sunil Rao', '2023-01-09', 'active']);
    // Vaccinations
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization, batch) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.aarav, 'COVID-19 (Covishield)', 1, '2021-06-12', 'Dr. Sunil Rao', 'Fortis Sunrise', 'BCH-2210']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization, batch) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.aarav, 'COVID-19 (Covishield)', 2, '2021-08-01', 'Dr. Sunil Rao', 'Fortis Sunrise', 'BCH-2287']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization, batch) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.aarav, 'Tetanus Booster', 1, '2018-05-20', 'Dr. Meera Nair', 'Apollo Medicity', 'TT-8851']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization, batch) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.aarav, 'Influenza (Seasonal)', 1, '2023-11-05', 'Dr. Sunil Rao', 'City Care Clinic', 'FLU-3044']);
    // Surgeries
    run('INSERT INTO surgeries (id, patient_id, procedure_name, date, surgeon, hospital, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('srg'), P.aarav, 'Appendectomy', '2018-05-18', 'Dr. R. Menon', 'Apollo Medicity', 'completed', 'Laparoscopic appendectomy, uneventful recovery']);
    // Hospitalizations
    run('INSERT INTO hospitalizations (id, patient_id, hospital, admission_date, discharge_date, reason, discharge_summary, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('hspn'), P.aarav, 'Apollo Medicity', '2018-05-17', '2018-05-21', 'Acute appendicitis', 'Recovered well, discharged in stable condition.', 'discharged']);
    // Consultations
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, notes, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.aarav, D.meera, '2023-06-18', 'Blood pressure follow-up', 'Occasional headache', 'Hypertension (controlled)', 'BP 128/84. Continue amlodipine. Review in 3 months.', 'Dr. Meera Nair', 'Apollo Medicity']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, notes, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.aarav, D.sunil, '2023-01-09', 'Annual health check', 'None', 'Type 2 Diabetes (newly diagnosed)', 'Fasting glucose elevated. Started metformin.', 'Dr. Sunil Rao', 'Fortis Sunrise']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, notes, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.aarav, D.meera, '2022-11-02', 'Cardiac clearance for travel', 'None', 'No cardiac abnormality', 'ECG normal, stress test normal.', 'Dr. Meera Nair', 'Apollo Medicity']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, notes, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.aarav, D.sunil, '2023-12-20', 'Seasonal flu', 'Fever, cough', 'Viral upper respiratory infection', 'Rest, hydration, paracetamol as needed.', 'Dr. Sunil Rao', 'City Care Clinic']);
    // Lab reports
    run('INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('lab'), P.aarav, 'Complete Blood Count', 'blood', '2023-12-20', 'City Care Diagnostics', 'Hb 14.2 g/dL, WBC 7200, Platelets 2.4L', 'Hb 13-17 g/dL', 'Within normal limits.', 'normal']);
    run('INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('lab'), P.aarav, 'Lipid Profile', 'blood', '2023-06-18', 'Apollo Diagnostics', 'Total Chol 214 mg/dL, LDL 132, HDL 38', 'Total Chol <200', 'Borderline high cholesterol. Review with cardiologist.', 'abnormal']);
    run('INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('lab'), P.aarav, 'HbA1c', 'blood', '2023-01-09', 'Fortis Diagnostics', '7.4%', '4.0-5.6%', 'Above target; continue diabetes management.', 'abnormal']);
    run('INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('lab'), P.aarav, 'Chest X-Ray', 'imaging', '2022-11-02', 'Apollo Imaging', 'No active disease', '-', 'Normal chest radiograph.', 'normal']);
    // Prescriptions
    const rx1 = id('rx');
    run('INSERT INTO prescriptions (id, prescription_no, patient_id, doctor_user_id, doctor_name, issued_at, valid_until, diagnosis, items, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [rx1, 'PX-AARAV-230618', P.aarav, D.meera, 'Dr. Meera Nair', '2023-06-18', '2023-09-18', 'Hypertension', JSON.stringify([{ medicine: 'Amlodipine', dosage: '5mg', frequency: 'Once daily', duration: '3 months', instructions: 'Take in the morning' }]), 'dispensed']);
    const rx2 = id('rx');
    run('INSERT INTO prescriptions (id, prescription_no, patient_id, doctor_user_id, doctor_name, issued_at, valid_until, diagnosis, items, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [rx2, 'PX-AARAV-231220', P.aarav, D.sunil, 'Dr. Sunil Rao', '2023-12-20', '2024-01-20', 'Viral upper respiratory infection', JSON.stringify([{ medicine: 'Paracetamol', dosage: '650mg', frequency: 'Every 8 hours as needed', duration: '5 days', instructions: 'After food' }, { medicine: 'Cetirizine', dosage: '10mg', frequency: 'Once at night', duration: '5 days', instructions: '' }]), 'dispensed']);
    const rx3 = id('rx');
    run('INSERT INTO prescriptions (id, prescription_no, patient_id, doctor_user_id, doctor_name, issued_at, valid_until, diagnosis, items, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [rx3, 'PX-AARAV-240115', P.aarav, D.meera, 'Dr. Meera Nair', '2024-01-15', '2024-04-15', 'Hypertension review', JSON.stringify([{ medicine: 'Amlodipine', dosage: '5mg', frequency: 'Once daily', duration: '3 months', instructions: 'Morning' }]), 'active']);
    // Dispensing history
    run('INSERT INTO medication_dispensing (id, patient_id, prescription_id, pharmacy_user_id, pharmacy_name, pharmacist_name, medicine_name, quantity, dose_instructions, dispensed_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('disp'), P.aarav, rx1, PH.rohan, 'City Care Pharmacy', 'Rohan Gupta', 'Amlodipine', '90 tablets', 'Once daily morning', '2023-06-19 10:30:00', 'dispensed']);
    run('INSERT INTO medication_dispensing (id, patient_id, prescription_id, pharmacy_user_id, pharmacy_name, pharmacist_name, medicine_name, quantity, dose_instructions, dispensed_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('disp'), P.aarav, rx2, PH.rohan, 'City Care Pharmacy', 'Rohan Gupta', 'Paracetamol', '15 tablets', 'Every 8 hours as needed', '2023-12-21 14:05:00', 'dispensed']);
  }

  // ---------- Records for other patients (lighter) ----------
  if ((one<{ c: number }>('SELECT COUNT(*) as c FROM consultations WHERE patient_id = ?', [P.ishita])?.c ?? 0) === 0) {
    run('INSERT INTO allergies (id, patient_id, allergen, reaction, severity) VALUES (?, ?, ?, ?, ?)', [id('alg'), P.ishita, 'Dust', 'Sneezing, watery eyes', 'moderate']);
    run('INSERT INTO allergies (id, patient_id, allergen, reaction, severity) VALUES (?, ?, ?, ?, ?)', [id('alg'), P.ishita, 'Pollen', 'Nasal congestion', 'mild']);
    run('INSERT INTO chronic_conditions (id, patient_id, condition_name, icd_code, diagnosed_date, status) VALUES (?, ?, ?, ?, ?, ?)', [id('cc'), P.ishita, 'Asthma', 'J45', '2010-04-22', 'active']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.ishita, 'Salbutamol Inhaler', '100mcg', 'As needed', 'inhalation', 'Dr. Arvind Patel', '2023-03-01', 'active']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.ishita, 'COVID-19 (Covaxin)', 1, '2021-07-10', 'Dr. Kavita Iyer', 'Manipal Health']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.ishita, D.arvind, '2023-08-14', 'Skin rash', 'Red patches on arm', 'Contact dermatitis', 'Dr. Arvind Patel', 'City Care Clinic']);
  }

  if ((one<{ c: number }>('SELECT COUNT(*) as c FROM surgeries WHERE patient_id = ?', [P.rohan])?.c ?? 0) === 0) {
    run('INSERT INTO surgeries (id, patient_id, procedure_name, date, surgeon, hospital, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('srg'), P.rohan, 'ACL Reconstruction', '2023-02-11', 'Dr. Farah Khan', 'Apollo Medicity', 'completed', 'Left knee, autograft']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.rohan, D.farah, '2023-01-30', 'Knee injury', 'Knee pain after football', 'Anterior cruciate ligament tear', 'Dr. Farah Khan', 'Apollo Medicity']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.rohan, 'Tetanus Booster', 1, '2023-02-11', 'Dr. Farah Khan', 'Apollo Medicity']);
  }

  if ((one<{ c: number }>('SELECT COUNT(*) as c FROM chronic_conditions WHERE patient_id = ?', [P.priya])?.c ?? 0) === 0) {
    run('INSERT INTO chronic_conditions (id, patient_id, condition_name, icd_code, diagnosed_date, status) VALUES (?, ?, ?, ?, ?, ?)', [id('cc'), P.priya, 'Type 2 Diabetes', 'E11', '2015-06-01', 'active']);
    run('INSERT INTO chronic_conditions (id, patient_id, condition_name, icd_code, diagnosed_date, status) VALUES (?, ?, ?, ?, ?, ?)', [id('cc'), P.priya, 'Hypertension', 'I10', '2016-03-14', 'active']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.priya, 'Metformin', '1000mg', 'Twice daily', 'oral', 'Dr. Sunil Rao', '2022-05-01', 'active']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.priya, 'Telmisartan', '40mg', 'Once daily', 'oral', 'Dr. Sunil Rao', '2022-05-01', 'active']);
    run('INSERT INTO lab_reports (id, patient_id, test_name, category, date, performed_by, result, normal_range, summary, result_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('lab'), P.priya, 'Kidney Function Test', 'blood', '2023-10-04', 'Fortis Diagnostics', 'Creatinine 1.1 mg/dL', '0.7-1.3 mg/dL', 'Within normal limits.', 'normal']);
  }

  if ((one<{ c: number }>('SELECT COUNT(*) as c FROM surgeries WHERE patient_id = ?', [P.arjun])?.c ?? 0) === 0) {
    run('INSERT INTO surgeries (id, patient_id, procedure_name, date, surgeon, hospital, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('srg'), P.arjun, 'Coronary Bypass (CABG)', '2021-11-30', 'Dr. Meera Nair', 'Apollo Medicity', 'completed', 'Triple vessel bypass']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.arjun, D.meera, '2023-09-19', 'Post-bypass review', 'None', 'Post-CABG stable', 'Dr. Meera Nair', 'Apollo Medicity']);
    run('INSERT INTO hospitalizations (id, patient_id, hospital, admission_date, discharge_date, reason, discharge_summary, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id('hspn'), P.arjun, 'Apollo Medicity', '2021-11-28', '2021-12-10', 'Coronary artery disease', 'Recovering well. Continue cardiac rehabilitation.', 'discharged']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.arjun, 'Aspirin', '75mg', 'Once daily', 'oral', 'Dr. Meera Nair', '2021-12-01', 'active']);
    run('INSERT INTO medications (id, patient_id, name, dosage, frequency, route, prescribed_by, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('med'), P.arjun, 'Atorvastatin', '20mg', 'Once at night', 'oral', 'Dr. Meera Nair', '2021-12-01', 'active']);
  }

  if ((one<{ c: number }>('SELECT COUNT(*) as c FROM vaccinations WHERE patient_id = ?', [P.sneha])?.c ?? 0) === 0) {
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.sneha, 'BCG', 1, '2015-08-01', 'Dr. Kavita Iyer', 'Manipal Health']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.sneha, 'Polio (OPV)', 1, '2015-08-01', 'Dr. Kavita Iyer', 'Manipal Health']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.sneha, 'MMR', 1, '2016-08-15', 'Dr. Kavita Iyer', 'Manipal Health']);
    run('INSERT INTO vaccinations (id, patient_id, vaccine_name, dose_number, date, administered_by, organization) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('vax'), P.sneha, 'Hepatitis B', 3, '2017-08-20', 'Dr. Kavita Iyer', 'Manipal Health']);
    run('INSERT INTO consultations (id, patient_id, doctor_user_id, date, reason, symptoms, diagnosis, provider_name, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('con'), P.sneha, D.kavita, '2023-05-12', 'Annual check-up', 'None', 'Healthy child', 'Dr. Kavita Iyer', 'Manipal Health']);
  }

  // ---------- Consents ----------
  const consentCount = one<{ c: number }>('SELECT COUNT(*) as c FROM consents')?.c ?? 0;
  if (consentCount === 0) {
    const hours = 24;
    const exp = new Date(Date.now() + hours * 3600000).toISOString();
    // Dr. Meera has active consent for Aarav (demo doctor flow)
    run('INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, duration_minutes, granted_at, expires_at, scope) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id('cst'), P.aarav, 'doctor', D.meera, 'Dr. Meera Nair', 'Apollo Medicity', JSON.stringify(['consultation', 'medication', 'prescription', 'lab', 'allergy', 'chronic', 'emergency']), 'approved', hours * 60, '2024-01-15 09:00:00', exp, 'Cardiac follow-up']);
    // Dr. Sunil has pending request for Aarav
    run('INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, access_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id('cst'), P.aarav, 'doctor', D.sunil, 'Dr. Sunil Rao', 'Fortis Sunrise', JSON.stringify(['consultation', 'medication', 'lab']), 'pending', 'Annual review']);
    // Pharmacist Rohan has active consent for Aarav (dispensing demo)
    run('INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, duration_minutes, granted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id('cst'), P.aarav, 'pharmacist', PH.rohan, 'Rohan Gupta', 'City Care Pharmacy', JSON.stringify(['prescription', 'medication', 'allergy']), 'approved', 24 * 60, '2024-01-15 09:30:00', exp]);
    // Expired consent for Priya from Dr. Arvind
    run('INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, duration_minutes, granted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id('cst'), P.priya, 'doctor', D.arvind, 'Dr. Arvind Patel', 'City Care Clinic', JSON.stringify(['consultation']), 'expired', 60, '2023-08-14 10:00:00', '2023-08-14 11:00:00']);
    // Pending request for Ishita from Dr. Kavita
    run('INSERT INTO consents (id, patient_id, requester_type, requester_user_id, requester_name, organization, requested_records, status, access_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id('cst'), P.ishita, 'doctor', D.kavita, 'Dr. Kavita Iyer', 'Manipal Health', JSON.stringify(['consultation', 'medication']), 'pending', 'Asthma review']);
  }

  // ---------- Notifications ----------
  const notifCount = one<{ c: number }>('SELECT COUNT(*) as c FROM notifications')?.c ?? 0;
  if (notifCount === 0) {
    run('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [id('ntf'), P.aarav, 'Welcome to ONESTOP HEALTH', 'Your digital Health ID is ready. It connects your lifetime medical journey.', 'system']);
    run('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [id('ntf'), P.aarav, 'New access request', 'Dr. Sunil Rao requested access to your records.', 'consent']);
    run('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [id('ntf'), D.meera, 'Access granted', 'Aarav Sharma granted you access for 24 hours.', 'consent']);
    run('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [id('ntf'), PH.rohan, 'Access granted', 'Aarav Sharma granted you prescription access.', 'consent']);
    run('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [id('ntf'), D.sunil, 'Verification complete', 'Your doctor account was verified.', 'system']);
  }

  // ---------- Audit logs ----------
  const auditCount = one<{ c: number }>('SELECT COUNT(*) as c FROM audit_logs')?.c ?? 0;
  if (auditCount === 0) {
    run('INSERT INTO audit_logs (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('aud'), 'system', null, 'Seed', null, 'system.seeded', 'system', null, JSON.stringify({ note: 'Demo data created' })]);
    run('INSERT INTO audit_logs (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('aud'), 'doctor', D.meera, 'Dr. Meera Nair', P.aarav, 'consent.granted_view', 'consents', null, JSON.stringify({ records: ['consultation', 'medication', 'lab'] })]);
    run('INSERT INTO audit_logs (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('aud'), 'pharmacist', PH.rohan, 'Rohan Gupta', P.aarav, 'medication.dispensed', 'prescriptions', null, JSON.stringify({ medicines: ['Paracetamol'] })]);
    run('INSERT INTO audit_logs (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('aud'), 'patient', P.aarav, 'Aarav Sharma', P.aarav, 'auth.login', 'users', P.aarav, null]);
    run('INSERT INTO audit_logs (id, actor_type, actor_user_id, actor_name, target_patient_id, action, resource, resource_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id('aud'), 'ai', null, 'ONESTOP AI', P.aarav, 'ai.query', 'ai', null, JSON.stringify({ question: 'What medicines am I taking?' })]);
  }

  // ---------- Appointments ----------
  const aptCount = one<{ c: number }>('SELECT COUNT(*) as c FROM appointments')?.c ?? 0;
  if (aptCount === 0) {
    run('INSERT INTO appointments (id, patient_id, doctor_user_id, date, time, reason, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('apt'), P.aarav, D.meera, '2024-02-15', '10:30', 'Cardiology follow-up', 'confirmed']);
    run('INSERT INTO appointments (id, patient_id, doctor_user_id, date, time, reason, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('apt'), P.aarav, D.sunil, '2024-02-20', '16:00', 'Diabetes check', 'pending']);
    run('INSERT INTO appointments (id, patient_id, doctor_user_id, date, time, reason, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [id('apt'), P.ishita, D.arvind, '2024-02-18', '11:15', 'Skin follow-up', 'confirmed']);
  }

  console.log('Seed complete.');
  console.log('Demo accounts (password: demo123):');
  console.log('  Patient    | 9910000001 | Aarav Sharma    | Health ID OSH-IND-A1B2C3D4');
  console.log('  Doctor     | 9920000001 | Dr. Meera Nair  | Verified');
  console.log('  Pharmacist | 9930000001 | Rohan Gupta     | Verified');
  console.log('  Admin      | 9900000000 | Health Admin');
}

const marker = one<{ c: number }>('SELECT COUNT(*) as c FROM users');
if ((marker?.c ?? 0) === 0) {
  seedAll();
} else {
  console.log('Database already seeded. Skipping.');
}
