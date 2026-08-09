import { useEffect, useState } from 'react';
import { Calendar, Check, X, CheckCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [tab, setTab] = useState('upcoming');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    try {
      const res = await api.get('/doctor/appointments');
      setAppointments(res.data.appointments);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function respond(id: string, action: string) {
    setBusy(true);
    try {
      await api.post(`/doctor/appointments/${id}/respond`, { action });
      toast.success(`Appointment ${action}.`);
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const upcoming = appointments.filter((a) => ['pending', 'confirmed', 'scheduled'].includes(a.status));
  const past = appointments.filter((a) => ['completed', 'cancelled'].includes(a.status));
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <div>
      <PageHeader title="Appointments" subtitle={`${upcoming.length} upcoming · ${past.length} past`} icon={<Calendar className="h-5 w-5" />} />

      <Tabs
        tabs={[
          { value: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { value: 'past', label: 'Past', count: past.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="mt-5 space-y-3">
        {list.length === 0 ? (
          <EmptyState title="No appointments here" description="Appointment requests from patients will appear in this list." />
        ) : (
          list.map((a) => (
            <Card key={a.id} padding="sm" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-medical-50 text-medical-600 flex flex-col items-center justify-center shrink-0">
                  <span className="text-base font-extrabold leading-none">{formatDate(a.date).split(' ')[0]}</span>
                  <span className="text-[10px] font-semibold">{formatDate(a.date).split(' ')[1]}</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-neutral2-900">{a.patient_name}</p>
                  <p className="text-xs text-neutral2-500 mt-0.5">{formatDate(a.date)} at {a.time}</p>
                  {a.reason && <p className="text-xs text-neutral2-500 mt-0.5">{a.reason}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                {a.status === 'pending' && (
                  <>
                    <Button size="sm" variant="success" loading={busy} onClick={() => respond(a.id, 'confirmed')}><Check className="h-4 w-4" /> Confirm</Button>
                    <Button size="sm" variant="outline" loading={busy} onClick={() => respond(a.id, 'cancelled')} className="text-red-600"><X className="h-4 w-4" /> Decline</Button>
                  </>
                )}
                {a.status === 'confirmed' && (
                  <Button size="sm" variant="outline" loading={busy} onClick={() => respond(a.id, 'completed')}><CheckCheck className="h-4 w-4" /> Mark completed</Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
