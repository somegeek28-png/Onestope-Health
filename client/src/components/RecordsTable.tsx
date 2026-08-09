import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { EmptyState } from './ui/Spinner';
import { formatDate, formatDateTime } from '../lib/utils';

export function RecordsTable({ records, kind }: { records: any[]; kind: string }) {
  if (!records || records.length === 0) {
    return <EmptyState title={`No ${kind.replace(/_/g, ' ')} on record`} description="Authorized providers can add records to your timeline." />;
  }

  switch (kind) {
    case 'medications':
      return <Medications records={records} />;
    case 'prescriptions':
      return <Prescriptions records={records} />;
    case 'vaccinations':
      return <Vaccinations records={records} />;
    case 'surgeries':
      return <Surgeries records={records} />;
    case 'lab_reports':
      return <LabReports records={records} />;
    case 'consultations':
      return <Consultations records={records} />;
    case 'hospitalizations':
      return <Hospitalizations records={records} />;
    case 'allergies':
      return <Allergies records={records} />;
    case 'chronic_conditions':
      return <Chronic records={records} />;
    case 'dispensing':
      return <Dispensing records={records} />;
    default:
      return null;
  }
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-neutral2-400 whitespace-nowrap">{children}</th>;
}
function Td({ children }: { children?: React.ReactNode }) {
  return <td className="px-4 py-3 text-sm text-neutral2-700 align-top">{children}</td>;
}
function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full"><tbody>{children}</tbody></table></div>;
}

function Medications({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((m) => (
        <Card key={m.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-neutral2-900">{m.name}</p>
            <p className="text-xs text-neutral2-500">{m.dosage} {m.frequency} {m.route ? `· ${m.route}` : ''}</p>
            <p className="text-xs text-neutral2-400 mt-0.5">Prescribed by {m.prescribed_by || '—'} · since {formatDate(m.start_date)}</p>
          </div>
          <div className="flex items-center gap-2">
            {m.end_date && <span className="text-xs text-neutral2-400">until {formatDate(m.end_date)}</span>}
            <Badge tone={m.status === 'active' ? 'green' : 'gray'}>{m.status}</Badge>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Prescriptions({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((p) => {
        const items = typeof p.items === 'string' ? JSON.parse(p.items || '[]') : p.items;
        return (
          <Card key={p.id} padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-sm font-bold text-medical-700">{p.prescription_no}</p>
              <Badge>{p.status}</Badge>
            </div>
            <p className="text-xs text-neutral2-500 mt-1">Dr. {p.doctor_name} · {formatDate(p.issued_at)} {p.valid_until ? `· valid until ${formatDate(p.valid_until)}` : ''}</p>
            {p.diagnosis && <p className="text-xs text-neutral2-600 mt-1"><span className="font-semibold">Diagnosis:</span> {p.diagnosis}</p>}
            <div className="mt-2 grid sm:grid-cols-2 gap-2">
              {items.map((it: any, i: number) => (
                <div key={i} className="bg-neutral2-50 rounded-lg px-3 py-2 text-xs">
                  <p className="font-bold text-neutral2-800">{it.medicine}</p>
                  <p className="text-neutral2-500">{it.dosage} · {it.frequency} · {it.duration}</p>
                  {it.instructions && <p className="text-neutral2-400">“{it.instructions}”</p>}
                </div>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function Vaccinations({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((v) => (
        <Card key={v.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-neutral2-900">{v.vaccine_name}</p>
            <p className="text-xs text-neutral2-500">Dose {v.dose_number} · {formatDate(v.date)}</p>
            <p className="text-xs text-neutral2-400">{v.administered_by} {v.organization ? `· ${v.organization}` : ''}{v.batch ? ` · Batch ${v.batch}` : ''}</p>
          </div>
          <Badge tone="green">Administered</Badge>
        </Card>
      ))}
    </div>
  );
}

function Surgeries({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((s) => (
        <Card key={s.id} padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-neutral2-900">{s.procedure_name}</p>
            <Badge tone={s.status === 'completed' ? 'green' : 'amber'}>{s.status}</Badge>
          </div>
          <p className="text-xs text-neutral2-500 mt-1">{formatDate(s.date)} · {s.hospital || '—'} {s.surgeon ? `· Surgeon: ${s.surgeon}` : ''}</p>
          {s.notes && <p className="text-xs text-neutral2-600 mt-1">{s.notes}</p>}
        </Card>
      ))}
    </div>
  );
}

function LabReports({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((l) => (
        <Card key={l.id} padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-neutral2-900">{l.test_name}</p>
              <p className="text-xs text-neutral2-500">{formatDate(l.date)} · {l.performed_by || '—'} · {l.category}</p>
            </div>
            <Badge tone={l.result_status === 'normal' ? 'green' : l.result_status === 'abnormal' ? 'amber' : 'red'}>{l.result_status}</Badge>
          </div>
          {l.result && <p className="mt-2 text-sm text-neutral2-700"><span className="font-semibold">Result:</span> {l.result}</p>}
          {l.normal_range && <p className="text-xs text-neutral2-500">Normal range: {l.normal_range}</p>}
          {l.summary && <p className="text-xs text-neutral2-500 mt-1">{l.summary}</p>}
        </Card>
      ))}
    </div>
  );
}

function Consultations({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((c) => (
        <Card key={c.id} padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-neutral2-900">{c.reason || 'Consultation'}</p>
            <span className="text-xs text-neutral2-400">{formatDate(c.date)}</span>
          </div>
          <p className="text-xs text-neutral2-500">{c.provider_name} {c.hospital_name ? `· ${c.hospital_name}` : ''}</p>
          {c.symptoms && <p className="mt-2 text-xs text-neutral2-600"><span className="font-semibold">Symptoms:</span> {c.symptoms}</p>}
          {c.diagnosis && <p className="text-xs text-neutral2-700 mt-1"><span className="font-semibold">Diagnosis:</span> {c.diagnosis}</p>}
          {c.notes && <p className="text-xs text-neutral2-500 mt-1">{c.notes}</p>}
        </Card>
      ))}
    </div>
  );
}

function Hospitalizations({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((h) => (
        <Card key={h.id} padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-neutral2-900">{h.hospital || 'Hospitalization'}</p>
            <Badge tone={h.status === 'discharged' ? 'green' : 'blue'}>{h.status}</Badge>
          </div>
          <p className="text-xs text-neutral2-500 mt-1">{formatDate(h.admission_date)} → {formatDate(h.discharge_date) || 'ongoing'}</p>
          {h.reason && <p className="text-xs text-neutral2-600 mt-1"><span className="font-semibold">Reason:</span> {h.reason}</p>}
          {h.discharge_summary && <p className="text-xs text-neutral2-500 mt-1">{h.discharge_summary}</p>}
        </Card>
      ))}
    </div>
  );
}

function Allergies({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((a) => (
        <Card key={a.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-neutral2-900">{a.allergen}</p>
            <p className="text-xs text-neutral2-500">{a.reaction || 'Reaction not specified'}</p>
          </div>
          <Badge tone={a.severity === 'severe' ? 'red' : a.severity === 'moderate' ? 'amber' : 'gray'}>{a.severity}</Badge>
        </Card>
      ))}
    </div>
  );
}

function Chronic({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((c) => (
        <Card key={c.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-neutral2-900">{c.condition_name}</p>
            <p className="text-xs text-neutral2-500">{c.icd_code ? `ICD ${c.icd_code} · ` : ''}diagnosed {formatDate(c.diagnosed_date)}</p>
            {c.notes && <p className="text-xs text-neutral2-400 mt-0.5">{c.notes}</p>}
          </div>
          <Badge tone={c.status === 'managed' ? 'green' : 'amber'}>{c.status}</Badge>
        </Card>
      ))}
    </div>
  );
}

function Dispensing({ records }: { records: any[] }) {
  return (
    <div className="space-y-3">
      {records.map((d) => (
        <Card key={d.id} padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-neutral2-900">{d.medicine_name}</p>
            <Badge>{d.status}</Badge>
          </div>
          <p className="text-xs text-neutral2-500 mt-1">Qty {d.quantity || '—'} · {d.pharmacy_name} · by {d.pharmacist_name}</p>
          <p className="text-xs text-neutral2-400">{formatDateTime(d.dispensed_at)}</p>
        </Card>
      ))}
    </div>
  );
}
