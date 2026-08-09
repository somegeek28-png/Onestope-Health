import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Pill, FileText, Syringe, Calendar, TestTube, ArrowRight, ShieldCheck, AlertTriangle, HeartPulse } from 'lucide-react';
import api from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { SkeletonCard, EmptyState } from '../../components/ui/Spinner';
import { MedicalTimeline } from '../../components/MedicalTimeline';
import { AiChat } from '../../components/AiChat';
import { formatDate, timeAgo } from '../../lib/utils';
import { useToast } from '../../components/ui/Toast';
import { errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';

export default function PatientDashboard() {
  const [data, setData] = useState<any>(null);
  const { error: toastError } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    api.get('/patient/overview').then((r) => setData(r.data)).catch((e) => toastError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <div className="max-w-7xl"><SkeletonCard /></div>;

  const c = data.counts;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${data.profile.full_name?.split(' ')[0]} 👋`}
        subtitle={`Your Health ID ${data.profile.health_id} · ${formatDate(new Date().toISOString())}`}
        actions={<Link to="/app/health-card"><Badge tone="green"><HeartPulse className="h-3 w-3" /> Health ID Active</Badge></Link>}
      />

      {/* Pending consent alert */}
      {data.pendingConsents.length > 0 && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><ShieldCheck className="h-5 w-5" /></div>
            <div>
              <p className="text-sm font-bold text-amber-800">{data.pendingConsents.length} access request{data.pendingConsents.length > 1 ? 's' : ''} awaiting your decision</p>
              <p className="text-xs text-amber-700">{data.pendingConsents.map((c: any) => c.requester_name).join(', ')} wants to view your records.</p>
            </div>
          </div>
          <Link to="/app/privacy" className="text-sm font-bold text-amber-800 hover:underline inline-flex items-center gap-1">Review <ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        <StatCard icon={<Pill className="h-5 w-5" />} label="Active meds" value={c.medications} tone="violet" to="/app/medications" />
        <StatCard icon={<FileText className="h-5 w-5" />} label="Prescriptions" value={c.prescriptions} tone="blue" to="/app/medical-records" />
        <StatCard icon={<Syringe className="h-5 w-5" />} label="Vaccinations" value={c.vaccinations} tone="green" to="/app/medical-records" />
        <StatCard icon={<TestTube className="h-5 w-5" />} label="Lab reports" value={c.labReports} tone="teal" to="/app/medical-records" />
        <StatCard icon={<Calendar className="h-5 w-5" />} label="Appointments" value={c.appointments} tone="amber" to="/app/appointments" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title="Recent activity"
              subtitle="Your latest medical timeline entries"
              action={<Link to="/app/medical-records" className="text-sm font-bold text-medical-700 hover:underline inline-flex items-center gap-1">View all <ArrowRight className="h-4 w-4" /></Link>}
            />
            {data.timeline.length === 0 ? (
              <EmptyState title="No records yet" description="Your timeline will appear here as authorized providers add records." />
            ) : (
              <MedicalTimeline entries={data.timeline.slice(0, 6)} />
            )}
          </Card>

          <Card>
            <CardHeader title="Upcoming appointments" action={<Link to="/app/appointments" className="text-sm font-bold text-medical-700 hover:underline">Manage</Link>} />
            {data.upcomingAppointments.length === 0 ? (
              <EmptyState title="No upcoming appointments" />
            ) : (
              <div className="space-y-3">
                {data.upcomingAppointments.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between bg-neutral2-50 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center"><Calendar className="h-5 w-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-neutral2-900">{a.doctor_name ?? 'Doctor'}</p>
                        <p className="text-xs text-neutral2-500">{formatDate(a.date)} · {a.time} · {a.reason}</p>
                      </div>
                    </div>
                    <Badge tone={a.status === 'confirmed' ? 'green' : 'amber'}>{a.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-medical-800 to-teal2-700 !border-transparent">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-white/90">Your Health Card</p>
              <HeartPulse className="h-5 w-5 text-teal2-200" />
            </div>
            <p className="mt-3 text-2xl font-mono font-extrabold text-white tracking-wider">{data.profile.health_id}</p>
            <p className="mt-1 text-sm text-white/70">{data.profile.full_name} · {data.profile.blood_group}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.pendingConsents.length > 0 && <Badge className="!bg-white/20 !border-white/30 !text-white"><AlertTriangle className="h-3 w-3" /> {data.pendingConsents.length} pending</Badge>}
            </div>
            <Link to="/app/health-card" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-white bg-white/15 hover:bg-white/25 rounded-xl px-4 py-2.5 transition-colors">
              Open Health Card <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>

          <div className="h-[420px]">
            <AiChat patientId={user?.id ?? ''} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone, to }: { icon: React.ReactNode; label: string; value: number; tone: string; to: string }) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-50 text-violet-600',
    blue: 'bg-medical-50 text-medical-600',
    green: 'bg-emerald-50 text-emerald-600',
    teal: 'bg-teal2-50 text-teal2-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
      <Link to={to} className="block bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-4">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>{icon}</div>
        <p className="mt-3 text-2xl font-extrabold text-neutral2-900 leading-none">{value}</p>
        <p className="mt-1 text-xs text-neutral2-500">{label}</p>
      </Link>
    </motion.div>
  );
}
