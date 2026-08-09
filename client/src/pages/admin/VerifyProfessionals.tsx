import { useEffect, useState } from 'react';
import { ClipboardCheck, Check, X, Ban, RotateCcw, FileBadge2 } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { Modal } from '../../components/ui/Modal';
import { TextArea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime, maskMobile } from '../../lib/utils';

export default function VerifyProfessionals() {
  const [tab, setTab] = useState('doctors');
  const [doctors, setDoctors] = useState<any[]>([]);
  const [pharmacists, setPharmacists] = useState<any[]>([]);
  const [reviewing, setReviewing] = useState<any>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    try {
      const [d, p] = await Promise.all([api.get('/admin/doctors'), api.get('/admin/pharmacists')]);
      setDoctors(d.data.doctors);
      setPharmacists(p.data.pharmacists);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function review(item: any, action: string) {
    setBusy(true);
    try {
      await api.post(`/admin/professionals/${tab === 'doctors' ? 'doctor' : 'pharmacist'}/${item.user_id}/review`, { action, notes });
      toast.success(`${item.full_name} → ${action}.`);
      setReviewing(null);
      setNotes('');
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const list = tab === 'doctors' ? doctors : pharmacists;
  const pending = list.filter((x) => x.status === 'pending');

  return (
    <div>
      <PageHeader title="Verify Professionals" subtitle="Review and verify doctor & pharmacist registrations" icon={<ClipboardCheck className="h-5 w-5" />} />

      <Tabs
        tabs={[
          { value: 'doctors', label: 'Doctors', count: doctors.length },
          { value: 'pharmacists', label: 'Pharmacists', count: pharmacists.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {pending.length > 0 && (
        <div className="mt-4 mb-2 text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          {pending.length} registration{pending.length > 1 ? 's' : ''} awaiting your review
        </div>
      )}

      <div className="mt-4 space-y-3">
        {list.length === 0 ? (
          <EmptyState title={`No ${tab} registered`} />
        ) : (
          list.map((item) => (
            <Card key={item.user_id} padding="sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-neutral2-900">{item.full_name}</p>
                    <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                    <Badge tone="gray"><FileBadge2 className="h-3 w-3" /> {item.license_number || item.pharmacy_license || 'No license'}</Badge>
                  </div>
                  <p className="text-xs text-neutral2-500 mt-1">
                    {tab === 'doctors' ? item.specialty : item.pharmacy_name}{item.organization ? ` · ${item.organization}` : ''}
                  </p>
                  <p className="text-xs text-neutral2-400 mt-1">Mobile {maskMobile(item.mobile)} · registered {formatDateTime(item.created_at)}</p>
                  {item.verification_notes && <p className="text-xs text-neutral2-500 mt-1">Notes: {item.verification_notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.status === 'pending' && (
                    <>
                      <Button size="sm" variant="success" onClick={() => setReviewing(item)}><Check className="h-4 w-4" /> Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => setReviewing(item)} className="text-red-600"><X className="h-4 w-4" /> Reject</Button>
                    </>
                  )}
                  {item.status === 'verified' && (
                    <Button size="sm" variant="outline" onClick={() => review(item, 'suspended')} className="text-amber-600"><Ban className="h-4 w-4" /> Suspend</Button>
                  )}
                  {['suspended', 'rejected'].includes(item.status) && (
                    <Button size="sm" variant="outline" onClick={() => review(item, 'active')}><RotateCcw className="h-4 w-4" /> Reinstate</Button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={!!reviewing}
        onClose={() => setReviewing(null)}
        title={`Review ${reviewing?.full_name ?? ''}`}
        subtitle={`${tab === 'doctors' ? 'Doctor' : 'Pharmacist'} verification decision`}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Button variant="success" loading={busy} onClick={() => review(reviewing, 'approved')}><Check className="h-4 w-4" /> Approve & verify</Button>
            <Button variant="danger" loading={busy} onClick={() => review(reviewing, 'rejected')}><X className="h-4 w-4" /> Reject</Button>
          </div>
          <TextArea label="Notes (optional)" placeholder="Verification notes for the professional…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Button variant="outline" onClick={() => review(reviewing, 'suspended')} full className="!text-amber-600"><Ban className="h-4 w-4" /> Suspend account</Button>
        </div>
      </Modal>
    </div>
  );
}
