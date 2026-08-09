import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, FileText, ShieldCheck, Calendar, ArrowRight, Users, Clock } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { SkeletonCard, EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../lib/auth';
import { formatDate, formatDateTime } from '../../lib/utils';

export default function DoctorDashboard() {
  const [data, setData] = useState<any>(null);
  const toast = useToast();
  const { user } = useAuth();

  useEffect(() => {
    api.get('/doctor/overview').then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <SkeletonCard />;

  const c = data.stats;

  return (
    <div>
      <PageHeader
        title={`Welcome, Dr. ${user?.fullName?.replace(/^Dr\.?\s*/i, '').split(' ')[0]}`}
        subtitle={`${data.patients.length} active patients · ${data.prescriptions} prescriptions written`}
        icon={<Stethoscope className="h-5 w-5" />}
        actions={<Badge tone={data.professionalStatus === 'verified' ? 'green' : 'amber'}><ShieldCheck className="h-3 w-3" /> {data.professionalStatus}</Badge>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<Users className="h-5 w-5" />} label="Active patients" value={data.patients.length} tone="blue" />
        <StatCard icon={<ShieldCheck className="h-5 w-5" />} label="Consents granted" value={c.consentsGranted} tone="green" />
        <StatCard icon={<FileText className="h-5 w-5" />} label="Prescriptions" value={c.prescriptions} tone="violet" />
        <StatCard icon={<Clock className="h-5 w-5" />} label="Pending requests" value={data.pendingRequests.length} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title="Your patients"
              subtitle="Patients who have granted you consent"
              action={<Link to="/app/patients" className="text-sm font-bold text-medical-700 hover:underline inline-flex items-center gap-1">View all <ArrowRight className="h-4 w-4" /></Link>}
            />
            {data.patients.length === 0 ? (
              <EmptyState title="No patients yet" description="Verify a patient's Health ID and request access to get started." />
            ) : (
              <div className="space-y-2.5">
                {data.patients.slice(0, 5).map((p: any) => (
                  <Link key={p.id} to={`/app/patient/${p.id}`} className="flex items-center justify-between bg-neutral2-50 hover:bg-medical-50 rounded-xl px-4 py-3 transition-colors">
                    <div>
                      <p className="text-sm font-bold text-neutral2-900">{p.full_name}</p>
                      <p className="font-mono text-xs text-medical-700">{p.health_id}</p>
                    </div>
                    <div className="text-right">
                      <Badge tone="green">Access active</Badge>
                      <p className="text-[11px] text-neutral2-400 mt-1">until {p.expires_at ? formatDateTime(p.expires_at) : '—'}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Upcoming appointments"
              action={<Link to="/app/schedule" className="text-sm font-bold text-medical-700 hover:underline inline-flex items-center gap-1">Manage <ArrowRight className="h-4 w-4" /></Link>}
            />
            {data.appointments.filter((a: any) => ['pending', 'confirmed', 'scheduled'].includes(a.status)).length === 0 ? (
              <EmptyState title="No upcoming appointments" />
            ) : (
              <div className="space-y-2.5">
                {data.appointments.filter((a: any) => ['pending', 'confirmed', 'scheduled'].includes(a.status)).slice(0, 5).map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between bg-neutral2-50 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center"><Calendar className="h-5 w-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-neutral2-900">{a.patient_name}</p>
                        <p className="text-xs text-neutral2-500">{formatDate(a.date)} · {a.time} · {a.reason}</p>
                      </div>
                    </div>
                    <Badge>{a.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Pending access requests" action={<Link to="/app/access" className="text-sm font-bold text-medical-700 hover:underline">All</Link>} />
            {data.pendingRequests.length === 0 ? (
              <EmptyState title="Nothing pending" description="Requests you send to patients will wait here for their approval." />
            ) : (
              <div className="space-y-2.5">
                {data.pendingRequests.slice(0, 4).map((r: any) => (
                  <div key={r.id} className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <p className="text-sm font-bold text-neutral2-900">{r.full_name}</p>
                    <p className="font-mono text-xs text-medical-700">{r.health_id}</p>
                    <p className="text-[11px] text-neutral2-500 mt-1">Requested {formatDateTime(r.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-gradient-to-br from-medical-800 to-teal2-700 !border-transparent text-white">
            <p className="text-sm font-bold text-white/90">Quick actions</p>
            <div className="mt-4 space-y-2.5">
              <Link to="/app/verify-patient" className="flex items-center justify-between bg-white/15 hover:bg-white/25 rounded-xl px-4 py-3 text-sm font-bold transition-colors">
                Verify a Health ID <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/app/schedule" className="flex items-center justify-between bg-white/15 hover:bg-white/25 rounded-xl px-4 py-3 text-sm font-bold transition-colors">
                Review appointments <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-50 text-violet-600', blue: 'bg-medical-50 text-medical-600',
    green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-4">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>{icon}</div>
      <p className="mt-3 text-2xl font-extrabold text-neutral2-900 leading-none">{value}</p>
      <p className="mt-1 text-xs text-neutral2-500">{label}</p>
    </motion.div>
  );
}
