import { useEffect, useState } from 'react';
import { ShieldCheck, Clock, EyeOff } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

const RECORD_LABELS: Record<string, string> = {
  consultation: 'Consultations', medication: 'Medications', prescription: 'Prescriptions', vaccination: 'Vaccinations',
  surgery: 'Surgeries', lab: 'Lab Reports', hospitalization: 'Hospitalizations', allergy: 'Allergies',
  chronic: 'Chronic Conditions', emergency: 'Emergency Profile',
};

export default function DoctorAccess() {
  const [consents, setConsents] = useState<any[]>([]);
  const [tab, setTab] = useState('pending');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/consent/professional').then((r) => setConsents(r.data.consents)).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = consents.filter((c) => c.status === 'pending');
  const active = consents.filter((c) => c.status === 'approved');
  const history = consents.filter((c) => ['denied', 'revoked', 'expired'].includes(c.status));
  const list = tab === 'pending' ? pending : tab === 'active' ? active : history;

  if (loading) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader
        title="Access Requests"
        subtitle="Track the access you have requested from patients"
        icon={<ShieldCheck className="h-5 w-5" />}
      />

      <Tabs
        tabs={[
          { value: 'pending', label: 'Waiting for approval', count: pending.length },
          { value: 'active', label: 'Active access', count: active.length },
          { value: 'history', label: 'History', count: history.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="mt-5 space-y-3">
        {list.length === 0 ? (
          <EmptyState
            title={tab === 'pending' ? 'Nothing waiting' : tab === 'active' ? 'No active access' : 'No history'}
            description="Verify a patient's Health ID and request access to begin."
          />
        ) : (
          list.map((c) => (
            <Card key={c.id} padding="sm" className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-neutral2-900">{c.patient_name}</p>
                  <span className="font-mono text-xs text-medical-700">{c.health_id}</span>
                  <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  {c.is_emergency === 1 && <Badge tone="red">Emergency</Badge>}
                </div>
                <p className="text-xs text-neutral2-600 mt-1.5">
                  Records: {(c.requested_records || []).map((r: string) => RECORD_LABELS[r] ?? r).join(', ') || '—'}
                </p>
                {c.access_reason && <p className="text-xs text-neutral2-500 mt-1">Reason: “{c.access_reason}”</p>}
                <p className="text-xs text-neutral2-400 mt-1 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {c.status === 'approved'
                    ? `Granted ${formatDateTime(c.granted_at)} · expires ${c.expires_at ? formatDateTime(c.expires_at) : 'never'}`
                    : `Requested ${formatDateTime(c.created_at)}${c.duration_minutes ? ` · for ${c.duration_minutes} min` : ''}`}
                </p>
              </div>
              {c.status === 'approved' && (
                <div className="text-right shrink-0">
                  <Badge tone="green"><EyeOff className="h-3 w-3" /> You can view this patient's records</Badge>
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
