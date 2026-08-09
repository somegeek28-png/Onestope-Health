import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FilePlus2, Pill, TestTube, Plus, Trash2, Save } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, TextArea } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

const META: Record<string, { title: string; subtitle: string; icon: any }> = {
  consultation: { title: 'Add consultation', subtitle: 'Record a consultation with diagnosis notes', icon: FilePlus2 },
  prescription: { title: 'Issue prescription', subtitle: 'Prescribe medicines and add them to active medication list', icon: Pill },
  lab: { title: 'Add lab report', subtitle: 'Record laboratory test results', icon: TestTube },
};

export default function DoctorAddRecord() {
  const { patientId } = useParams();
  const [params] = useSearchParams();
  const type = (params.get('type') === 'prescription' ? 'prescription' : params.get('type') === 'lab' ? 'lab' : 'consultation');
  const navigate = useNavigate();
  const toast = useToast();

  const [patient, setPatient] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [consult, setConsult] = useState({ date: new Date().toISOString().split('T')[0], reason: '', symptoms: '', diagnosis: '', notes: '', hospitalName: '' });
  const [rx, setRx] = useState({ diagnosis: '', validUntil: '', items: [{ medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }] });
  const [lab, setLab] = useState({ testName: '', category: 'blood', date: new Date().toISOString().split('T')[0], performedBy: '', result: '', normalRange: '', summary: '', resultStatus: 'normal' });

  useEffect(() => {
    api.get(`/doctor/patients/${patientId}/records`).then((r) => setPatient(r.data.patient)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const meta = META[type];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (type === 'consultation') {
        await api.post(`/doctor/patients/${patientId}/consultations`, consult);
        toast.success('Consultation recorded.');
      } else if (type === 'prescription') {
        const res = await api.post(`/doctor/patients/${patientId}/prescriptions`, rx);
        toast.success(`Prescription ${res.data.prescriptionNo} issued.`);
      } else {
        await api.post(`/doctor/patients/${patientId}/lab-reports`, lab);
        toast.success('Lab report saved.');
      }
      navigate(`/app/patient/${patientId}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function updateItem(i: number, field: string, value: string) {
    setRx((s) => ({ ...s, items: s.items.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)) }));
  }

  return (
    <div>
      <Link to={`/app/patient/${patientId}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral2-500 hover:text-medical-700 mb-4">
        <ArrowLeft className="h-4 w-4" /> Back to patient
      </Link>

      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center">{meta.icon && <meta.icon className="h-5 w-5" />}</div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-neutral2-900 tracking-tight">{meta.title}</h1>
            <p className="text-sm text-neutral2-500 mt-0.5">{meta.subtitle}</p>
          </div>
        </div>
        {patient && (
          <div className="mt-4 flex items-center gap-3 bg-white rounded-2xl border border-neutral2-200/70 shadow-soft px-4 py-3">
            <Badge tone="green">Patient verified</Badge>
            <p className="text-sm font-bold text-neutral2-900">{patient.full_name}</p>
            <p className="font-mono text-xs text-medical-700">{patient.health_id}</p>
            <p className="text-xs text-neutral2-400 ml-auto hidden sm:block">Blood {patient.blood_group || '—'} · DOB {formatDate(patient.dob)}</p>
          </div>
        )}
      </div>

      <Card>
        <form onSubmit={submit} className="space-y-5">
          {type === 'consultation' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input type="date" label="Date" value={consult.date} onChange={(e) => setConsult({ ...consult, date: e.target.value })} required />
                <Input label="Reason" placeholder="Chief complaint" value={consult.reason} onChange={(e) => setConsult({ ...consult, reason: e.target.value })} required />
              </div>
              <TextArea label="Symptoms" placeholder="Reported symptoms…" value={consult.symptoms} onChange={(e) => setConsult({ ...consult, symptoms: e.target.value })} />
              <TextArea label="Diagnosis" placeholder="Diagnosis notes…" value={consult.diagnosis} onChange={(e) => setConsult({ ...consult, diagnosis: e.target.value })} />
              <TextArea label="Clinical notes" placeholder="Additional notes…" value={consult.notes} onChange={(e) => setConsult({ ...consult, notes: e.target.value })} />
              <Input label="Hospital / clinic" placeholder="Where the consultation happened" value={consult.hospitalName} onChange={(e) => setConsult({ ...consult, hospitalName: e.target.value })} />
            </>
          )}

          {type === 'prescription' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Diagnosis" placeholder="e.g. Hypertension" value={rx.diagnosis} onChange={(e) => setRx({ ...rx, diagnosis: e.target.value })} required />
                <Input type="date" label="Valid until (optional)" value={rx.validUntil} onChange={(e) => setRx({ ...rx, validUntil: e.target.value })} />
              </div>
              <div>
                <p className="text-sm font-semibold text-neutral2-700 mb-2">Medicines</p>
                <div className="space-y-3">
                  {rx.items.map((item, i) => (
                    <div key={i} className="rounded-xl border border-neutral2-200 p-4 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Input placeholder="Medicine name" value={item.medicine} onChange={(e) => updateItem(i, 'medicine', e.target.value)} required />
                        <Input placeholder="Dosage, e.g. 10mg" value={item.dosage} onChange={(e) => updateItem(i, 'dosage', e.target.value)} required />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Input placeholder="Frequency, e.g. once daily" value={item.frequency} onChange={(e) => updateItem(i, 'frequency', e.target.value)} required />
                        <Input placeholder="Duration, e.g. 7 days" value={item.duration} onChange={(e) => updateItem(i, 'duration', e.target.value)} required />
                      </div>
                      <TextArea placeholder="Instructions (optional)" value={item.instructions} onChange={(e) => updateItem(i, 'instructions', e.target.value)} />
                      {rx.items.length > 1 && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setRx((s) => ({ ...s, items: s.items.filter((_, idx) => idx !== i) }))} className="text-red-600">
                          <Trash2 className="h-4 w-4" /> Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setRx((s) => ({ ...s, items: [...s.items, { medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }] }))}>
                  <Plus className="h-4 w-4" /> Add medicine
                </Button>
              </div>
            </>
          )}

          {type === 'lab' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Test name" placeholder="e.g. Complete Blood Count" value={lab.testName} onChange={(e) => setLab({ ...lab, testName: e.target.value })} required />
                <Select label="Category" value={lab.category} onChange={(e) => setLab({ ...lab, category: e.target.value })}>
                  {['blood', 'urine', 'imaging', 'cardiac', 'metabolic', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input type="date" label="Date" value={lab.date} onChange={(e) => setLab({ ...lab, date: e.target.value })} required />
                <Select label="Result status" value={lab.resultStatus} onChange={(e) => setLab({ ...lab, resultStatus: e.target.value })}>
                  <option value="normal">Normal</option>
                  <option value="abnormal">Abnormal</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Performed by" placeholder="Lab / technician" value={lab.performedBy} onChange={(e) => setLab({ ...lab, performedBy: e.target.value })} />
                <Input label="Normal range" placeholder="e.g. 13.5–17.5 g/dL" value={lab.normalRange} onChange={(e) => setLab({ ...lab, normalRange: e.target.value })} />
              </div>
              <TextArea label="Result" placeholder="Result value / findings…" value={lab.result} onChange={(e) => setLab({ ...lab, result: e.target.value })} />
              <TextArea label="Summary" placeholder="Interpretation…" value={lab.summary} onChange={(e) => setLab({ ...lab, summary: e.target.value })} />
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate(`/app/patient/${patientId}`)}>Cancel</Button>
            <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save record</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
