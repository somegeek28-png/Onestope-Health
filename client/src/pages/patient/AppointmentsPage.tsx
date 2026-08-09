import { useEffect, useState } from 'react';
import { Calendar, CalendarPlus, MapPin, Stethoscope } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, TextArea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [bookOpen, setBookOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ doctorUserId: '', date: '', time: '', reason: '' });
  const toast = useToast();

  async function load() {
    try {
      const [a, d] = await Promise.all([api.get('/patient/appointments'), api.get('/public/doctors')]);
      setAppointments(a.data.appointments);
      setDoctors(d.data.doctors);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/patient/appointments', { ...form, time: form.time || '09:00' });
      toast.success('Appointment requested. The doctor will confirm.');
      setBookOpen(false);
      setForm({ doctorUserId: '', date: '', time: '', reason: '' });
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function cancel(id: string) {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await api.post(`/patient/appointments/${id}/cancel`);
      toast.success('Appointment cancelled.');
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{['h-28', 'h-28', 'h-28'].map((h, i) => <div key={i} className={`${h} bg-neutral2-100 rounded-2xl`} />)}</div>;
  }

  const upcoming = appointments.filter((a) => ['pending', 'confirmed', 'scheduled'].includes(a.status));

  return (
    <div>
      <PageHeader
        title="Appointments"
        subtitle={`${upcoming.length} upcoming · ${appointments.length} total`}
        icon={<Calendar className="h-5 w-5" />}
        actions={
          <Button onClick={() => setBookOpen(true)}>
            <CalendarPlus className="h-4 w-4" /> Book appointment
          </Button>
        }
      />

      {appointments.length === 0 ? (
        <EmptyState title="No appointments yet" description="Book your first consultation with a verified doctor." />
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => (
            <Card key={a.id} padding="sm" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-medical-50 text-medical-600 flex flex-col items-center justify-center shrink-0">
                  <span className="text-base font-extrabold leading-none">{formatDate(a.date).split(' ')[0]}</span>
                  <span className="text-[10px] font-semibold">{formatDate(a.date).split(' ')[1]}</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-neutral2-900">Dr. {a.doctor_name}</p>
                  <p className="text-xs text-neutral2-500 mt-0.5">{formatDate(a.date)} at {a.time}</p>
                  {a.reason && <p className="text-xs text-neutral2-500 mt-0.5">{a.reason}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                {a.status !== 'cancelled' && a.status !== 'completed' && (
                  <Button variant="ghost" size="sm" onClick={() => cancel(a.id)} className="text-red-600 hover:bg-red-50">
                    Cancel
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Book an appointment" subtitle="Request a slot with a verified doctor">
        <form onSubmit={book} className="space-y-4">
          <Select label="Doctor" value={form.doctorUserId} onChange={(e) => setForm({ ...form, doctorUserId: e.target.value })} required>
            <option value="">Select a doctor…</option>
            {doctors.map((d) => (
              <option key={d.user_id} value={d.user_id}>
                Dr. {d.name?.replace(/^Dr\.?\s*/i, '')} — {d.specialty} {d.organization ? `· ${d.organization}` : ''}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input type="date" label="Date" value={form.date} min={new Date().toISOString().split('T')[0]} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            <Select label="Time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
              {['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <TextArea label="Reason for visit" placeholder="Briefly describe your concern…" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
          <div className="flex gap-3 justify-end pt-1">
            <Button type="button" variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}><CalendarPlus className="h-4 w-4" /> Request appointment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
