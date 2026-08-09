import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Stethoscope, FilePlus2, Pill, TestTube, Plus, ShieldCheck, AlertTriangle } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, TextArea } from '../../components/ui/Input';
import { MedicalTimeline } from '../../components/MedicalTimeline';
import { RecordsTable } from '../../components/RecordsTable';
import { EmptyState } from '../../components/ui/Spinner';
import { AiChat } from '../../components/AiChat';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

export default function DoctorPatientView() {
  const { patientId } = useParams();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState('overview');
  const [sectionData, setSectionData] = useState<any>(null);
  const toast = useToast();

  useEffect(() => {
    api.get(`/doctor/patients/${patientId}/records`).then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  async function openSection(section: string) {
    setSectionData(null);
    const res = await api.get(`/doctor/patients/${patientId}/records/${section}`).catch((e) => { toast.error(errorMessage(e)); return null; });
    if (res) setSectionData(res.data.records);
  }

  if (!data) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-24 bg-neutral2-100 rounded-2xl" />)}</div>;

  const p = data.patient;

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'timeline', label: 'Timeline' },
    { value: 'medications', label: 'Medications' },
    { value: 'consultations', label: 'Consultations' },
    { value: 'prescriptions', label: 'Prescriptions' },
    { value: 'lab-reports', label: 'Lab Reports' },
  ];

  return (
    <div>
      <Link to="/app/patients" className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral2-500 hover:text-medical-700 mb-4">
        <ArrowLeft className="h-4 w-4" /> My patients
      </Link>

      <PageHeader
        title={p.full_name}
        subtitle={`${p.health_id} · ${formatDate(p.dob)} · ${p.gender} · Blood ${p.blood_group || '—'}`}
        icon={<Stethoscope className="h-5 w-5" />}
        actions={<Badge tone="green"><ShieldCheck className="h-3 w-3" /> Consent active</Badge>}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Tabs tabs={tabs} value={tab} onChange={(v) => { setTab(v); if (v !== 'overview' && v !== 'timeline') openSection(v); }} />
          <div className="mt-5">
            {tab === 'overview' && <Overview p={p} summary={data.summary} />}
            {tab === 'timeline' && (data.timeline.length === 0 ? <EmptyState title="No records" /> : <MedicalTimeline entries={data.timeline} />)}
            {tab !== 'overview' && tab !== 'timeline' && (sectionData ? <RecordsTable records={sectionData} kind={tab} /> : <Loading />)}
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Add records" subtitle="Logged to the audit trail and the patient is notified" />
            <div className="space-y-2.5">
              <Link to={`/app/patient/${patientId}/add?type=consultation`} className="flex items-center gap-3 rounded-xl bg-neutral2-50 hover:bg-medical-50 px-4 py-3 text-sm font-bold text-neutral2-800 transition-colors">
                <span className="h-8 w-8 rounded-lg bg-medical-100 text-medical-700 flex items-center justify-center"><FilePlus2 className="h-4 w-4" /></span> Consultation notes
              </Link>
              <Link to={`/app/patient/${patientId}/add?type=prescription`} className="flex items-center gap-3 rounded-xl bg-neutral2-50 hover:bg-medical-50 px-4 py-3 text-sm font-bold text-neutral2-800 transition-colors">
                <span className="h-8 w-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center"><Pill className="h-4 w-4" /></span> Prescription
              </Link>
              <Link to={`/app/patient/${patientId}/add?type=lab`} className="flex items-center gap-3 rounded-xl bg-neutral2-50 hover:bg-medical-50 px-4 py-3 text-sm font-bold text-neutral2-800 transition-colors">
                <span className="h-8 w-8 rounded-lg bg-teal2-100 text-teal2-700 flex items-center justify-center"><TestTube className="h-4 w-4" /></span> Lab report
              </Link>
            </div>
          </Card>

          <Card>
            <p className="text-sm font-bold text-neutral2-900 mb-2">ONESTOP AI · {p.full_name.split(' ')[0]}'s records</p>
            <div className="h-[380px]">
              <AiChat patientId={patientId ?? ''} placeholder="Summarize this patient's history…" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Overview({ p, summary }: { p: any; summary: any }) {
  return (
    <div className="space-y-4">
      {summary.allergies.length > 0 && (
        <Card className="border-red-200 bg-red-50/40">
          <p className="text-sm font-bold text-red-700 flex items-center gap-1.5 mb-2"><AlertTriangle className="h-4 w-4" /> Allergies</p>
          <div className="flex flex-wrap gap-2">
            {summary.allergies.map((a: any) => <Badge key={a.allergen} tone="red">{a.allergen} {a.severity ? `(${a.severity})` : ''}</Badge>)}
          </div>
        </Card>
      )}
      {summary.chronic.length > 0 && (
        <Card>
          <p className="text-sm font-bold text-neutral2-900 mb-2">Chronic conditions</p>
          <div className="flex flex-wrap gap-2">
            {summary.chronic.map((c: any) => <Badge key={c.condition_name} tone="amber">{c.condition_name} {c.icd_code ? `(${c.icd_code})` : ''}</Badge>)}
          </div>
        </Card>
      )}
      {summary.medications.length > 0 && (
        <Card>
          <p className="text-sm font-bold text-neutral2-900 mb-2">Active medications</p>
          <div className="flex flex-wrap gap-2">
            {summary.medications.map((m: any, i: number) => (
              <span key={i} className="inline-flex items-center gap-1.5 bg-violet-50 border border-violet-200 rounded-full px-3 py-1.5 text-xs font-semibold text-neutral2-800">
                {m.name} <span className="text-neutral2-400 font-normal">{m.dosage} · {m.frequency}</span>
              </span>
            ))}
          </div>
        </Card>
      )}
      {summary.allergies.length === 0 && summary.chronic.length === 0 && summary.medications.length === 0 && (
        <EmptyState title="No summary data" description="No active allergies, chronic conditions or medications on record." />
      )}
    </div>
  );
}

function Loading() {
  return <div className="animate-pulse space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-16 bg-neutral2-100 rounded-xl" />)}</div>;
}
