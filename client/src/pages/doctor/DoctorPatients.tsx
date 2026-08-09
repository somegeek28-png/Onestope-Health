import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ArrowRight, ShieldCheck, Clock } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export default function DoctorPatients() {
  const [patients, setPatients] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/doctor/overview').then((r) => {
      setPatients(r.data.patients);
      setPending(r.data.pendingRequests);
    }).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader title="My Patients" subtitle="Patients who have active consent with you" icon={<Stethoscope className="h-5 w-5" />} />

      {pending.length > 0 && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <p className="text-sm font-bold text-amber-800 flex items-center gap-2"><Clock className="h-4 w-4" /> {pending.length} request{pending.length > 1 ? 's' : ''} awaiting patient approval</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {pending.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-2 bg-white border border-amber-200 rounded-full px-3 py-1 text-xs font-semibold text-neutral2-700">
                {r.full_name} <span className="font-mono text-medical-700">{r.health_id}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {patients.length === 0 ? (
        <EmptyState
          title="No active patients"
          description="Verify a patient's Health ID and request access. Once they approve, their records appear here."
          action={<Link to="/app/verify-patient" className="text-sm font-bold text-medical-700 hover:underline inline-flex items-center gap-1">Verify Health ID <ArrowRight className="h-4 w-4" /></Link>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.map((p) => (
            <Link key={p.id} to={`/app/patient/${p.id}`}>
              <Card hover className="h-full">
                <div className="flex items-center justify-between">
                  <Badge tone="green"><ShieldCheck className="h-3 w-3" /> Access active</Badge>
                  <ArrowRight className="h-4 w-4 text-neutral2-300" />
                </div>
                <h3 className="mt-4 text-base font-extrabold text-neutral2-900">{p.full_name}</h3>
                <p className="font-mono text-xs text-medical-700 mt-0.5">{p.health_id}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Array.isArray(p.requested_records) && p.requested_records.slice(0, 4).map((r: string) => (
                    <Badge key={r} tone="gray" className="!text-[10px]">{r}</Badge>
                  ))}
                </div>
                <p className="mt-4 text-[11px] text-neutral2-400">Granted {formatDateTime(p.granted_at)} · expires {p.expires_at ? formatDateTime(p.expires_at) : '—'}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
