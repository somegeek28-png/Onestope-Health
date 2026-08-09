import { useEffect, useState } from 'react';
import { Users, Search, BadgeCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge, statusTone } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { formatDate, maskMobile } from '../../lib/utils';

export default function ManagePatients() {
  const [patients, setPatients] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/patients').then((r) => setPatients(r.data.patients)).catch((e) => toast.error(errorMessage(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = patients.filter((p) =>
    `${p.full_name} ${p.health_id ?? ''} ${p.mobile}`.toLowerCase().includes(query.toLowerCase())
  );

  const withId = patients.filter((p) => p.health_id).length;

  if (loading) return <div className="animate-pulse space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-16 bg-neutral2-100 rounded-2xl" />)}</div>;

  return (
    <div>
      <PageHeader
        title="Patients"
        subtitle={`${patients.length} registered · ${withId} with issued Health ID`}
        icon={<Users className="h-5 w-5" />}
      />

      <div className="relative max-w-md mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
        <Input className="pl-10" placeholder="Search by name, Health ID or mobile…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-neutral2-100 text-left text-[11px] font-bold uppercase tracking-wide text-neutral2-400">
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Health ID</th>
                <th className="px-5 py-3">Mobile</th>
                <th className="px-5 py-3">ID Status</th>
                <th className="px-5 py-3">Medications</th>
                <th className="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="py-10"><EmptyState title="No patients found" /></div></td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="border-b border-neutral2-50 hover:bg-neutral2-50/60">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-bold text-neutral2-900">{p.full_name}</p>
                      <p className="text-xs text-neutral2-400">{p.email || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.health_id ? (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-medical-700">
                          <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" /> {p.health_id}
                        </span>
                      ) : <span className="text-xs text-neutral2-400">Not issued</span>}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-neutral2-600">{maskMobile(p.mobile)}</td>
                    <td className="px-5 py-3.5"><Badge tone={statusTone(p.id_status)}>{p.id_status}</Badge></td>
                    <td className="px-5 py-3.5 text-sm text-neutral2-600">{p.medication_count}</td>
                    <td className="px-5 py-3.5 text-xs text-neutral2-500">{formatDate(p.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
