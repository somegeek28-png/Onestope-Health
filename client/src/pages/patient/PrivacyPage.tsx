import { useEffect, useState } from 'react';
import { ShieldCheck, EyeOff, KeyRound, Clock, Check, X } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

const RECORD_LABELS: Record<string, string> = {
  consultation: 'Consultations', medication: 'Medications', prescription: 'Prescriptions', vaccination: 'Vaccinations',
  surgery: 'Surgeries', lab: 'Lab Reports', hospitalization: 'Hospitalizations', allergy: 'Allergies',
  chronic: 'Chronic Conditions', emergency: 'Emergency Profile',
};

export default function PrivacyPage() {
  const [consents, setConsents] = useState<any[]>([]);
  const [tab, setTab] = useState('pending');
  const [approving, setApproving] = useState<any>(null);
  const [duration, setDuration] = useState(60);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    try {
      const res = await api.get('/consent/patient');
      setConsents(res.data.consents);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function act(id: string, action: string, extra?: any) {
    setBusy(true);
    try {
      await api.post(`/consent/${id}/respond`, { action, ...extra });
      toast.success(action === 'approved' ? 'Access granted.' : 'Request denied.');
      setApproving(null);
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm('Revoke this access immediately? The professional will lose access right away.')) return;
    setBusy(true);
    try {
      await api.post(`/consent/${id}/revoke`, {});
      toast.success('Access revoked.');
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const pending = consents.filter((c) => c.status === 'pending');
  const active = consents.filter((c) => c.status === 'approved');
  const history = consents.filter((c) => ['denied', 'revoked', 'expired'].includes(c.status));

  const list = tab === 'pending' ? pending : tab === 'active' ? active : history;

  if (loading) return <div className="animate-pulse space-y-4">{['h-24', 'h-24'].map((h, i) => <div key={i} className={`${h} bg-neutral2-100 rounded-2xl`} />)}</div>;

  return (
    <div>
      <PageHeader
        title="Privacy & Consent"
        subtitle="You control exactly who can read your health records — and for how long"
        icon={<ShieldCheck className="h-5 w-5" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <Stat label="Pending requests" value={pending.length} tone="amber" />
        <Stat label="Active grants" value={active.length} tone="green" />
        <Stat label="Revoked / expired" value={history.length} tone="red" />
      </div>

      <Tabs
        tabs={[
          { value: 'pending', label: 'Pending', count: pending.length },
          { value: 'active', label: 'Active', count: active.length },
          { value: 'history', label: 'History', count: history.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="mt-5 space-y-3">
        {list.length === 0 ? (
          <EmptyState
            title={tab === 'pending' ? 'No pending requests' : tab === 'active' ? 'No active access' : 'No history'}
            description={tab === 'active' ? 'When you approve access, professionals can read only the record types you allow.' : 'Requests from verified doctors and pharmacists will appear here.'}
          />
        ) : (
          list.map((c) => (
            <Card key={c.id} padding="sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-neutral2-900">
                      {c.requester_name} <span className="font-normal text-neutral2-400">· {c.requester_type}</span>
                    </p>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                    {c.is_emergency === 1 && <Badge tone="red"><KeyRound className="h-3 w-3" /> Emergency</Badge>}
                  </div>
                  <p className="text-xs text-neutral2-500 mt-1">{c.organization || 'Independent'}</p>
                  <p className="text-xs text-neutral2-600 mt-1.5">
                    Accessing: {(c.requested_records || []).map((r: string) => RECORD_LABELS[r] ?? r).join(', ') || '—'}
                  </p>
                  {c.access_reason && <p className="text-xs text-neutral2-500 mt-1">Reason: “{c.access_reason}”</p>}
                  <p className="text-xs text-neutral2-400 mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {c.status === 'approved'
                      ? `Granted ${formatDateTime(c.granted_at)} · expires ${c.expires_at ? formatDateTime(c.expires_at) : 'never'}`
                      : `Requested ${formatDateTime(c.created_at)}${c.duration_minutes ? ` · for ${c.duration_minutes} min` : ''}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {c.status === 'pending' && (
                    <>
                      <Button size="sm" variant="success" onClick={() => setApproving(c)}><Check className="h-4 w-4" /> Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => act(c.id, 'denied')} className="text-red-600" disabled={busy}><X className="h-4 w-4" /> Deny</Button>
                    </>
                  )}
                  {c.status === 'approved' && (
                    <Button size="sm" variant="danger" onClick={() => revoke(c.id)} disabled={busy}><EyeOff className="h-4 w-4" /> Revoke</Button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={!!approving}
        onClose={() => setApproving(null)}
        title="Approve access"
        subtitle={`Grant ${approving?.requester_name} access to your records`}
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
            They will be able to read only: {(approving?.requested_records || []).map((r: string) => RECORD_LABELS[r] ?? r).join(', ')}
          </div>
          <Select label="Access duration" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value))}>
            <option value="60">1 hour</option>
            <option value="240">4 hours</option>
            <option value="1440">24 hours</option>
            <option value="4320">3 days</option>
          </Select>
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setApproving(null)}>Cancel</Button>
            <Button variant="success" loading={busy} onClick={() => approving && act(approving.id, 'approved', { durationMinutes: duration })}>
              <Check className="h-4 w-4" /> Approve
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'amber' | 'green' | 'red' }) {
  const colors = { amber: 'text-amber-600 bg-amber-50 border-amber-200', green: 'text-emerald-600 bg-emerald-50 border-emerald-200', red: 'text-red-600 bg-red-50 border-red-200' };
  return (
    <div className={`rounded-2xl border px-4 py-3 ${colors[tone]}`}>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-xs font-semibold opacity-80 mt-0.5">{label}</p>
    </div>
  );
}
