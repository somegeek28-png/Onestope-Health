import { useState } from 'react';
import { ScanLine, Search, ShieldCheck, QrCode, BadgeCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select, TextArea } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';

const RECORDS = [
  { value: 'consultation', label: 'Consultations' },
  { value: 'medication', label: 'Medications' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'vaccination', label: 'Vaccinations' },
  { value: 'surgery', label: 'Surgeries' },
  { value: 'lab', label: 'Lab Reports' },
  { value: 'hospitalization', label: 'Hospitalizations' },
  { value: 'allergy', label: 'Allergies' },
  { value: 'chronic', label: 'Chronic Conditions' },
  { value: 'emergency', label: 'Emergency Profile' },
];

export default function VerifyPatientPage() {
  const { user } = useAuth();
  const isPharmacist = user?.role === 'pharmacist';
  const [method, setMethod] = useState<'healthId' | 'qr'>('healthId');
  const [query, setQuery] = useState('');
  const [patient, setPatient] = useState<any>(null);
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState(60);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 3) return;
    setPatient(null);
    setSelected([]);
    setSearched(false);
    setBusy(true);
    try {
      const endpoint = isPharmacist ? '/pharmacist/patients/lookup' : '/doctor/patients/lookup';
      const res = await api.post(endpoint, { query: query.trim(), method });
      setPatient(res.data.patient);
      setSearched(true);
    } catch (err) {
      toast.error(errorMessage(err));
      setSearched(true);
    } finally {
      setBusy(false);
    }
  }

  function toggle(rec: string) {
    setSelected((s) => (s.includes(rec) ? s.filter((r) => r !== rec) : [...s, rec]));
  }

  async function requestAccess() {
    if (selected.length === 0) {
      toast.error('Select at least one record category.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/consent/request', {
        healthId: patient.health_id,
        records: selected,
        accessReason: reason,
        durationMinutes: duration,
      });
      toast.success('Access request sent. Waiting for patient approval.');
      setPatient(null);
      setQuery('');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={isPharmacist ? 'Verify a patient' : 'Verify a patient & request access'}
        subtitle="Look up a patient by Health ID or scan their secure QR token"
        icon={<ScanLine className="h-5 w-5" />}
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex gap-1 bg-neutral2-100 p-1 rounded-xl w-fit mb-5">
            {(['healthId', 'qr'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMethod(m)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${method === m ? 'bg-white text-medical-700 shadow-sm' : 'text-neutral2-500'}`}
              >
                {m === 'healthId' ? <Search className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
                {m === 'healthId' ? 'Health ID' : 'QR token'}
              </button>
            ))}
          </div>

          <form onSubmit={lookup} className="space-y-4">
            <Input
              label={method === 'healthId' ? 'Health ID' : 'QR token'}
              placeholder={method === 'healthId' ? 'e.g. OSH-IND-A1B2C3D4' : 'Paste or scan the token…'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="font-mono"
              required
            />
            {method === 'qr' && (
              <p className="text-xs text-neutral2-500 flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> The QR contains only a secure revocable token — no medical data leaves the patient's card.</p>
            )}
            <Button type="submit" loading={busy} full><Search className="h-4 w-4" /> Look up patient</Button>
          </form>

          {searched && !patient && (
            <div className="mt-5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              Patient not found. Double-check the {method === 'healthId' ? 'Health ID' : 'token'}.
            </div>
          )}

          {patient && (
            <div className="mt-6 rounded-2xl bg-gradient-to-br from-medical-50 to-teal2-50 border border-medical-200 p-5">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-white text-medical-600 flex items-center justify-center"><BadgeCheck className="h-6 w-6" /></div>
                <div>
                  <p className="text-base font-extrabold text-neutral2-900">{patient.full_name}</p>
                  <p className="font-mono text-xs text-medical-700">{patient.health_id}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div className="bg-white/70 rounded-xl px-3 py-2"><p className="text-[10px] uppercase font-bold text-neutral2-400">DOB</p><p className="font-bold text-neutral2-800">{formatDate(patient.dob)}</p></div>
                <div className="bg-white/70 rounded-xl px-3 py-2"><p className="text-[10px] uppercase font-bold text-neutral2-400">Gender</p><p className="font-bold text-neutral2-800 capitalize">{patient.gender || '—'}</p></div>
                <div className="bg-white/70 rounded-xl px-3 py-2"><p className="text-[10px] uppercase font-bold text-neutral2-400">Blood</p><p className="font-bold text-neutral2-800">{patient.blood_group || '—'}</p></div>
              </div>
              <Badge tone={patient.id_status === 'active' ? 'green' : 'red'} className="mt-3">{patient.id_status}</Badge>
            </div>
          )}
        </Card>

        {patient && (
          <Card>
            <h3 className="text-base font-bold text-neutral2-900 mb-1">Request access</h3>
            <p className="text-sm text-neutral2-500 mb-4">The patient must approve before you can view any of these records.</p>

            <p className="text-sm font-semibold text-neutral2-700 mb-2">Record categories</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {RECORDS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => toggle(r.value)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                    selected.includes(r.value) ? 'bg-medical-700 text-white border-medical-700' : 'bg-white text-neutral2-600 border-neutral2-300 hover:border-medical-400'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <Select label="Access duration" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value))}>
                <option value="60">1 hour</option>
                <option value="240">4 hours</option>
                <option value="1440">24 hours</option>
                <option value="4320">3 days</option>
                <option value="10080">7 days</option>
              </Select>
              <TextArea label="Reason (optional)" placeholder="e.g. Routine follow-up for hypertension…" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button onClick={requestAccess} loading={busy} full><ShieldCheck className="h-4 w-4" /> Send access request</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
