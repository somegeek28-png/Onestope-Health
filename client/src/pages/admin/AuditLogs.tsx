import { useEffect, useState } from 'react';
import { History, Search, Activity, User, ShieldCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

const ACTION_TONE: Record<string, string> = {
  consent: 'blue',
  prescription: 'violet',
  medication: 'teal',
  patient: 'green',
  record: 'blue',
  emergency: 'red',
  security: 'red',
  qr: 'amber',
  hospital: 'gray',
  doctor: 'teal',
  pharmacist: 'teal',
  appointment: 'amber',
  login: 'gray',
};

export default function AuditLogs() {
  const [audit, setAudit] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/audit').then((r) => setAudit(r.data.audit)).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = audit.filter((a) =>
    `${a.actor_name ?? ''} ${a.action} ${a.actor_type ?? ''} ${a.resource ?? ''}`.toLowerCase().includes(query.toLowerCase())
  );

  if (loading) return <div className="animate-pulse space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-14 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle={`${audit.length} recorded actions — every access is logged`} icon={<History className="h-5 w-5" />} />

      <div className="relative max-w-md mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
        <Input className="pl-10" placeholder="Search actor, action, resource…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No audit entries" description="Actions will be recorded here as the platform is used." />
      ) : (
        <div className="space-y-2">
          {filtered.map((a) => {
            const actionKey = a.action?.split('.')[0] ?? '';
            const detail = a.detail;
            const detailStr = typeof detail === 'string' ? detail : detail ? JSON.stringify(detail) : null;
            return (
              <Card key={a.id} padding="sm">
                <button onClick={() => setOpenRow(openRow === a.id ? null : a.id)} className="w-full flex flex-wrap items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-neutral2-100 text-neutral2-500 flex items-center justify-center shrink-0">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-neutral2-900 truncate">{a.action}</p>
                      <p className="text-xs text-neutral2-500 flex items-center gap-1"><User className="h-3 w-3" /> {a.actor_name || 'system'} · {a.actor_type || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone={(ACTION_TONE[actionKey] as any) || 'gray'}>{a.actor_type}</Badge>
                    <span className="text-xs text-neutral2-400">{formatDateTime(a.created_at)}</span>
                  </div>
                </button>
                {(openRow === a.id) && (
                  <div className="mt-3 pt-3 border-t border-neutral2-100 space-y-1.5 text-xs text-neutral2-500">
                    {a.target_patient_id && <p className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Patient: <span className="font-mono">{a.target_patient_id}</span></p>}
                    {a.resource && <p>Resource: <span className="font-mono">{a.resource}</span> {a.resource_id ? `(id: ${a.resource_id})` : ''}</p>}
                    {detailStr && <p className="text-neutral2-600">Detail: <span className="font-mono">{detailStr}</span></p>}
                    {a.ip && <p>IP: {a.ip}</p>}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
