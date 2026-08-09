import { useEffect, useState } from 'react';
import { Pill, FileText, Package } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Tabs } from '../../components/ui/Tabs';
import { RecordsTable } from '../../components/RecordsTable';
import { AiChat } from '../../components/AiChat';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../lib/auth';

export default function MedicationsPage() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState('medications');
  const toast = useToast();
  const { user } = useAuth();

  useEffect(() => {
    api.get('/patient/records').then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <div className="animate-pulse space-y-4">{['h-24', 'h-24'].map((h, i) => <div key={i} className={`${h} bg-neutral2-100 rounded-xl`} />)}</div>;

  const active = data.medications.filter((m: any) => m.status === 'active');

  return (
    <div>
      <PageHeader
        title="Medications & Prescriptions"
        subtitle={`${active.length} active medication${active.length === 1 ? '' : 's'} in your current regimen`}
        icon={<Pill className="h-5 w-5" />}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {active.length > 0 && (
            <Card className="bg-gradient-to-br from-violet-50 to-white border-violet-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg bg-violet-500 text-white flex items-center justify-center"><Pill className="h-4 w-4" /></div>
                <h3 className="text-sm font-bold text-neutral2-900">Current medications</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {active.map((m: any) => (
                  <span key={m.id} className="inline-flex items-center gap-2 bg-white border border-violet-200 rounded-full px-3 py-1.5 text-sm font-semibold text-neutral2-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {m.name} <span className="text-neutral2-400 font-normal">{m.dosage} · {m.frequency}</span>
                  </span>
                ))}
              </div>
            </Card>
          )}

          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'medications', label: 'Medications', count: data.medications.length },
              { value: 'prescriptions', label: 'Prescriptions', count: data.prescriptions.length },
              { value: 'dispensing', label: 'Dispensed', count: data.dispensing.length },
            ]}
          />
          <div className="mt-4">
            {tab === 'medications' && <RecordsTable records={data.medications} kind="medications" />}
            {tab === 'prescriptions' && <RecordsTable records={data.prescriptions} kind="prescriptions" />}
            {tab === 'dispensing' && <RecordsTable records={data.dispensing} kind="dispensing" />}
          </div>
        </div>

        <div>
          <p className="text-sm font-bold text-neutral2-700 mb-2 flex items-center gap-1.5"><FileText className="h-4 w-4" /> Ask ONESTOP AI</p>
          <div className="h-[480px]">
            <AiChat patientId={user?.id ?? ''} placeholder="e.g. What medicines am I taking?" />
          </div>
        </div>
      </div>
    </div>
  );
}
