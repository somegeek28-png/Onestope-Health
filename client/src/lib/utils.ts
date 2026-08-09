export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function timeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(dateStr);
}

export function maskMobile(mobile?: string): string {
  if (!mobile) return '—';
  return mobile.replace(/^(\d{2})\d{4}(\d{4})$/, '$1****$2');
}

export const RECORD_TYPES: { value: string; label: string; emoji: string }[] = [
  { value: 'consultation', label: 'Consultations', emoji: 'Stethoscope' },
  { value: 'medication', label: 'Medications', emoji: 'Pill' },
  { value: 'prescription', label: 'Prescriptions', emoji: 'FileText' },
  { value: 'vaccination', label: 'Vaccinations', emoji: 'Syringe' },
  { value: 'surgery', label: 'Surgeries', emoji: 'Activity' },
  { value: 'lab_report', label: 'Lab Reports', emoji: 'TestTube' },
  { value: 'hospitalization', label: 'Hospitalizations', emoji: 'Hospital' },
  { value: 'allergy', label: 'Allergies', emoji: 'AlertTriangle' },
  { value: 'chronic_condition', label: 'Chronic Conditions', emoji: 'HeartPulse' },
  { value: 'dispensing', label: 'Dispensed', emoji: 'Package' },
];
