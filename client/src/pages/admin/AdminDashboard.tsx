import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Stethoscope, Building2, Pill, ShieldCheck, Activity, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { timeAgo } from '../../lib/utils';

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/overview').then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <div className="animate-pulse space-y-6">{[0, 1].map((i) => <div key={i} className="h-40 bg-neutral2-100 rounded-2xl" />)}</div>;

  const c = data.counts;
  const pending = c.pendingDoctors + c.pendingPharmacists;

  return (
    <div>
      <PageHeader
        title="Platform Analytics"
        subtitle="Health ecosystem at a glance"
        icon={<Activity className="h-5 w-5" />}
        actions={pending > 0 ? <Badge tone="amber"><AlertTriangle className="h-3 w-3" /> {pending} verification{ pending > 1 ? 's' : ''} pending</Badge> : <Badge tone="green">All verifications reviewed</Badge>}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        <Stat icon={<Users className="h-5 w-5" />} label="Patients" value={c.patients} sub={`${c.patientsWithId} with Health ID`} tone="blue" />
        <Stat icon={<Stethoscope className="h-5 w-5" />} label="Doctors" value={c.doctors} sub={`${c.doctorsVerified} verified`} tone="teal" />
        <Stat icon={<Pill className="h-5 w-5" />} label="Pharmacists" value={c.pharmacists} sub={`${c.pharmacistsVerified} verified`} tone="violet" />
        <Stat icon={<Building2 className="h-5 w-5" />} label="Hospitals" value={c.hospitals} sub="& clinics" tone="amber" />
        <Stat icon={<ShieldCheck className="h-5 w-5" />} label="Active consents" value={c.consentsActive} sub={`${c.emergencyAccess} emergency`} tone="green" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <p className="text-base font-bold text-neutral2-900 mb-4">Recent platform activity</p>
          {data.recentActivity.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            <div className="space-y-2.5">
              {data.recentActivity.map((a: any) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 bg-neutral2-50 rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-medical-50 text-medical-600 flex items-center justify-center shrink-0"><Activity className="h-4 w-4" /></div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-neutral2-900 truncate">{a.action}</p>
                      <p className="text-xs text-neutral2-500 truncate">{a.actor_name || 'system'} · {a.actor_type || '—'}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge>{a.actor_type}</Badge>
                    <p className="text-[11px] text-neutral2-400 mt-0.5">{timeAgo(a.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <p className="text-base font-bold text-neutral2-900 mb-4">Verification queue</p>
            <div className="space-y-3">
              <Link to="/app/verify-professionals" className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-neutral2-900">Doctor registrations</p>
                  <p className="text-xs text-neutral2-500">{c.pendingDoctors} awaiting review</p>
                </div>
                <Badge tone="amber">{c.pendingDoctors}</Badge>
              </Link>
              <Link to="/app/verify-professionals" className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-neutral2-900">Pharmacist registrations</p>
                  <p className="text-xs text-neutral2-500">{c.pendingPharmacists} awaiting review</p>
                </div>
                <Badge tone="amber">{c.pendingPharmacists}</Badge>
              </Link>
            </div>
          </Card>

          <Card>
            <p className="text-base font-bold text-neutral2-900 mb-4">Doctors by specialty</p>
            {data.doctorsBySpecialty.length === 0 ? (
              <EmptyState title="No verified doctors" />
            ) : (
              <div className="space-y-2.5">
                {data.doctorsBySpecialty.map((d: any) => (
                  <div key={d.specialty}>
                    <div className="flex justify-between text-xs font-semibold text-neutral2-600 mb-1">
                      <span>{d.specialty}</span><span>{d.c}</span>
                    </div>
                    <div className="h-2 bg-neutral2-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (d.c / Math.max(1, data.doctorsBySpecialty[0].c)) * 100)}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full bg-gradient-to-r from-medical-600 to-teal2-500 rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: number; sub: string; tone: string }) {
  const tones: Record<string, string> = {
    blue: 'bg-medical-50 text-medical-600', teal: 'bg-teal2-50 text-teal2-600',
    violet: 'bg-violet-50 text-violet-600', amber: 'bg-amber-50 text-amber-600', green: 'bg-emerald-50 text-emerald-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-4">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>{icon}</div>
      <p className="mt-3 text-2xl font-extrabold text-neutral2-900 leading-none">{value}</p>
      <p className="mt-1 text-xs text-neutral2-500">{label}</p>
      <p className="text-[11px] text-neutral2-400">{sub}</p>
    </div>
  );
}
