import { useEffect, useState } from 'react';
import { Building2, Plus, MapPin, Phone } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

export default function ManageHospitals() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'hospital', city: '', address: '', phone: '' });
  const toast = useToast();

  async function load() {
    try {
      const res = await api.get('/admin/hospitals');
      setHospitals(res.data.hospitals);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/hospitals', form);
      toast.success('Hospital added.');
      setAddOpen(false);
      setForm({ name: '', type: 'hospital', city: '', address: '', phone: '' });
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Hospitals & Clinics"
        subtitle={`${hospitals.length} facilities on the network`}
        icon={<Building2 className="h-5 w-5" />}
        actions={<Button onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add facility</Button>}
      />

      {hospitals.length === 0 ? (
        <EmptyState title="No facilities yet" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {hospitals.map((h) => (
            <Card key={h.id} className="h-full">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center"><Building2 className="h-5 w-5" /></div>
                <Badge tone={h.type === 'hospital' ? 'blue' : 'teal'}>{h.type}</Badge>
              </div>
              <h3 className="mt-4 text-base font-extrabold text-neutral2-900">{h.name}</h3>
              {(h.city || h.address) && <p className="mt-1 text-xs text-neutral2-500 flex items-center gap-1"><MapPin className="h-3 w-3" /> {[h.city, h.address].filter(Boolean).join(' · ')}</p>}
              {h.phone && <p className="mt-1 text-xs text-neutral2-500 flex items-center gap-1"><Phone className="h-3 w-3" /> {h.phone}</p>}
              <p className="mt-3 text-[11px] text-neutral2-400">Added {formatDate(h.created_at)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add facility" subtitle="Register a hospital or clinic on the network">
        <form onSubmit={create} className="space-y-4">
          <Input label="Facility name" placeholder="e.g. AIIMS Delhi" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="hospital">Hospital</option>
            <option value="clinic">Clinic</option>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add facility</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
