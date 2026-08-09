import { useEffect, useState } from 'react';
import { Sparkles, ShieldCheck, MessageSquareQuote, Users } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { PageHeader } from '../components/ui/Avatar';
import { Card } from '../components/ui/Card';
import { AiChat } from '../components/AiChat';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ui/Toast';

export default function AiPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isPatient = user?.role === 'patient';
  const [patients, setPatients] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    if (isPatient) return;
    api.get('/doctor/overview').then((r) => {
      const list = r.data.patients ?? [];
      setPatients(list);
      if (list.length > 0) setSelected(list[0].id);
    }).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPatient]);

  const patientId = isPatient ? user?.id ?? '' : selected;

  return (
    <div>
      <PageHeader
        title="ONESTOP AI Assistant"
        subtitle={isPatient ? 'Ask questions about your own authorized health records' : 'Ask questions about a patient’s records you have active consent for'}
        icon={<Sparkles className="h-5 w-5" />}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {!isPatient && (
            <Card padding="sm" className="mb-4">
              <p className="text-sm font-bold text-neutral2-900 flex items-center gap-2 mb-2"><Users className="h-4 w-4" /> Patient</p>
              {patients.length === 0 ? (
                <p className="text-xs text-neutral2-500">No patients with active consent yet.</p>
              ) : (
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  className="w-full rounded-xl border border-neutral2-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name} · {p.health_id}</option>
                  ))}
                </select>
              )}
            </Card>
          )}
          <div className="h-[65vh] min-h-[500px]">
            <AiChat patientId={patientId} placeholder={isPatient ? 'Ask anything about your health records…' : 'Summarize this patient’s history…'} />
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-bold text-neutral2-900 flex items-center gap-2 mb-3"><ShieldCheck className="h-4 w-4 text-emerald-600" /> How it stays private</h3>
            <ul className="space-y-2.5 text-xs text-neutral2-600">
              <li><b>Authorized data only</b> — the AI answers from records; it never invents or guesses numbers.</li>
              <li><b>Consent enforced</b> — the same consent rules that govern access apply to the assistant.</li>
              <li><b>Tool-checked</b> — every answer can show the exact record tools it used.</li>
              <li><b>Not a diagnosis</b> — guidance only. Always consult a doctor for medical decisions.</li>
            </ul>
          </Card>
          <Card>
            <h3 className="text-sm font-bold text-neutral2-900 flex items-center gap-2 mb-3"><MessageSquareQuote className="h-4 w-4 text-medical-600" /> Try asking</h3>
            <ul className="space-y-2 text-sm text-neutral2-700">
              <li>“What medicines are currently active?”</li>
              <li>“Summarize recent lab results”</li>
              <li>“When was the last surgery?”</li>
              <li>“What are the known allergies?”</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
