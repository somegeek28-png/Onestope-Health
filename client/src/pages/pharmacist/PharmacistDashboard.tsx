import { useEffect, useState } from 'react';
import { Pill, Package, Users, ShieldCheck, Clock, ScanLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/utils';

export default function PharmacistDashboard() {
  const [data, setData] = useState<any>(null);
  const toast = useToast();
  const { user } = useAuth();

  useEffect(() => {
    api.get('/pharmacist/overview').then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-24 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.fullName?.split(' ')[0]}`}
        subtitle={data.pharmacy?.pharmacy_name || 'Pharmacy dashboard'}
        icon={<Pill className="h-5 w-5" />}
        actions={<Badge tone="green"><ShieldCheck className="h-3 w-3" /> Verified pharmacy</Badge>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={<Package className="h-5 w-5" />} label="Total dispensed" value={data.stats.totalDispensed} tone="blue" />
        <Stat icon={<Clock className="h-5 w-5" />} label="Dispensed today" value={data.stats.today} tone="teal" />
        <Stat icon={<Users className="h-5 w-5" />} label="Active patients" value={data.activePatients.length} tone="green" />
        <Stat icon={<Clock className="h-5 w-5" />} label="Pending access" value={data.pendingRequests.length} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader title="Recent dispensing" subtitle="Your latest dispensed medicines" action={<Link to="/app/dispense" className="text-sm font-bold text-medical-700 hover:underline">Dispense new</Link>} />
            {data.dispensing.length === 0 ? (
              <EmptyState title="Nothing dispensed yet" />
            ) : (
              <div className="space-y-2.5">
                {data.dispensing.slice(0, 8).map((d: any) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 bg-neutral2-50 rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-neutral2-900">{d.medicine_name}</p>
                      <p className="text-xs text-neutral2-500">for {d.patient_name} · Qty {d.quantity || '—'}</p>
                    </div>
                    <div className="text-right">
                      <Badge tone="green">{d.status}</Badge>
                      <p className="text-[11px] text-neutral2-400 mt-1">{formatDateTime(d.dispensed_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Pending access requests" />
            {data.pendingRequests.length === 0 ? (
              <EmptyState title="None pending" description="Access requests you send to patients wait here for approval." />
            ) : (
              <div className="space-y-2.5">
                {data.pendingRequests.map((r: any) => (
                  <div key={r.id} className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <p className="text-sm font-bold text-neutral2-900">{r.full_name}</p>
                    <p className="font-mono text-xs text-medical-700">{r.health_id}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-gradient-to-br from-teal2-700 to-medical-800 !border-transparent text-white">
            <p className="text-sm font-bold text-white/90 flex items-center gap-2"><ScanLine className="h-4 w-4" /> Dispense a prescription</p>
            <Link to="/app/dispense" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-white bg-white/15 hover:bg-white/25 rounded-xl px-4 py-2.5 transition-colors">
              Open dispense flow
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  const tones: Record<string, string> = {
    blue: 'bg-medical-50 text-medical-600', teal: 'bg-teal2-50 text-teal2-600',
    green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-4">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>{icon}</div>
      <p className="mt-3 text-2xl font-extrabold text-neutral2-900 leading-none">{value}</p>
      <p className="mt-1 text-xs text-neutral2-500">{label}</p>
    </div>
  );
}
