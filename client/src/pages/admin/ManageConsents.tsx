import { useEffect, useState } from 'react';
import { ShieldCheck, Search, Clock } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

const RECORD_LABELS: Record<string, string> = {
  consultation: 'Consultations', medication: 'Medications', prescription: 'Prescriptions', vaccination: 'Vaccinations',
  surgery: 'Surgeries', lab: 'Lab Reports', hospitalization: 'Hospitalizations', allergy: 'Allergies',
  chronic: 'Chronic Conditions', emergency: 'Emergency Profile',
};

export default function ManageConsents() {
  const [consents, setConsents] = useState<any[]>([]);
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/consents').then((r) => setConsents(r.data.consents)).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = consents.filter((c) => c.status === 'pending');
  const active = consents.filter((c) => c.status === 'approved');
  const others = consents.filter((c) => !['pending', 'approved'].includes(c.status));
  const list = tab === 'pending' ? pending : tab === 'active' ? active : others;

  const filtered = list.filter((c) =>
    `${c.patient_name ?? ''} ${c.requester_name ?? ''} ${c.health_id ?? ''}`.toLowerCase().includes(query.toLowerCase())
  );

  if (loading) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader title="Consent Registry" subtitle="Every data access across the platform — full transparency" icon={<ShieldCheck className="h-5 w-5" />} />

      <Tabs
        tabs={[
          { value: 'active', label: 'Active access', count: active.length },
          { value: 'pending', label: 'Pending', count: pending.length },
          { value: 'history', label: 'Denied / revoked / expired', count: others.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="relative max-w-md mt-4 mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
        <Input className="pl-10" placeholder="Search patient or requester…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Nothing here" />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Card key={c.id} padding="sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-neutral2-900">{c.patient_name} <span className="font-normal text-neutral2-400">· {c.requester_name} ({c.requester_type})</span></p>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                    {c.is_emergency === 1 && <Badge tone="red">Emergency</Badge>}
                  </div>
                  <p className="font-mono text-xs text-medical-700 mt-0.5">{c.health_id}</p>
                  <p className="text-xs text-neutral2-600 mt-1.5">
                    Records: {(c.requested_records || []).map((r: string) => RECORD_LABELS[r] ?? r).join(', ') || '—'}
                  </p>
                  <p className="text-xs text-neutral2-400 mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {c.status === 'approved'
                      ? `Granted ${formatDateTime(c.granted_at)} · expires ${c.expires_at ? formatDateTime(c.expires_at) : 'never'}`
                      : `Requested ${formatDateTime(c.created_at)}${c.duration_minutes ? ` · for ${c.duration_minutes} min` : ''}`}
                  </p>
                </div>
                {c.organization && <Badge tone="gray" className="shrink-0">{c.organization}</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
