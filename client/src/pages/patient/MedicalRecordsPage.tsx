import { useEffect, useState } from 'react';
import { Search, Filter, ClipboardList } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/ui/Spinner';
import { MedicalTimeline } from '../../components/MedicalTimeline';
import { RecordsTable } from '../../components/RecordsTable';
import { useToast } from '../../components/ui/Toast';

const SECTIONS = [
  { value: 'timeline', label: 'Timeline' },
  { value: 'consultations', label: 'Consultations' },
  { value: 'medications', label: 'Medications' },
  { value: 'prescriptions', label: 'Prescriptions' },
  { value: 'vaccinations', label: 'Vaccinations' },
  { value: 'surgeries', label: 'Surgeries' },
  { value: 'lab_reports', label: 'Lab Reports' },
  { value: 'hospitalizations', label: 'Hospitalizations' },
  { value: 'allergies', label: 'Allergies' },
  { value: 'chronic_conditions', label: 'Chronic Conditions' },
  { value: 'dispensing', label: 'Dispensed' },
];

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<any>(null);
  const [section, setSection] = useState('timeline');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const toast = useToast();

  useEffect(() => {
    api.get('/patient/records').then((r) => setRecords(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!records) return <div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full border-[3px] border-medical-200 border-t-medical-600 h-8 w-8" /></div>;

  const filterOptions = [
    { value: 'all', label: 'All' },
    { value: 'consultation', label: 'Consultations' },
    { value: 'medication', label: 'Medications' },
    { value: 'prescription', label: 'Prescriptions' },
    { value: 'vaccination', label: 'Vaccinations' },
    { value: 'surgery', label: 'Surgeries' },
    { value: 'lab_report', label: 'Lab Reports' },
    { value: 'hospitalization', label: 'Hospitalizations' },
    { value: 'allergy', label: 'Allergies' },
    { value: 'chronic_condition', label: 'Chronic' },
  ];

  return (
    <div>
      <PageHeader
        title="Medical Records"
        subtitle="Your searchable lifetime medical timeline"
        icon={<ClipboardList className="h-5 w-5" />}
      />

      {section === 'timeline' ? (
        <>
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search records… e.g. amlodipine, surgery, HbA1c"
                className="w-full rounded-xl border border-neutral2-300 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
              <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-neutral2-300 bg-white pl-9 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500">
                {filterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <Tabs tabs={SECTIONS} value={section} onChange={setSection} />
          <div className="mt-5">
            <TimelineWithState query={query} filter={filter} />
          </div>
        </>
      ) : (
        <Tabs tabs={SECTIONS} value={section} onChange={setSection} />
      )}

      {section !== 'timeline' && <div className="mt-5"><RecordsTable records={records[section]} kind={section} /></div>}
    </div>
  );
}

function TimelineWithState({ query, filter }: { query: string; filter: string }) {
  const [timeline, setTimeline] = useState<any[] | null>(null);
  useEffect(() => {
    let alive = true;
    api.get('/patient/timeline', { params: { q: query, filter } }).then((r) => alive && setTimeline(r.data.timeline)).catch(() => alive && setTimeline([]));
    return () => { alive = false; };
  }, [query, filter]);

  if (!timeline) return <div className="animate-pulse space-y-4">{['h-20', 'h-20', 'h-20'].map((h, i) => <div key={i} className={`${h} bg-neutral2-100 rounded-xl`} />)}</div>;
  if (timeline.length === 0) return <EmptyState title="No records match" description="Try a different search term or filter." />;
  return <MedicalTimeline entries={timeline} />;
}
