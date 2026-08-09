import { useState } from 'react';
import { motion } from 'framer-motion';
import { Pill, Search, ShieldCheck, ClipboardList, CheckCircle2, BadgeCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate, formatDateTime } from '../../lib/utils';

interface RxItem {
  medicine: string;
  dosage: string;
  frequency: string;
  duration?: string;
}

export default function DispensePage() {
  const [step, setStep] = useState(1);
  const [patient, setPatient] = useState<any>(null);
  const [rx, setRx] = useState<any>(null);
  const [healthId, setHealthId] = useState('');
  const [rxNo, setRxNo] = useState('');
  const [selected, setSelected] = useState<Record<string, { quantity: string; instructions: string }>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function lookupPatient(e: React.FormEvent) {
    e.preventDefault();
    if (healthId.trim().length < 8) return;
    setBusy(true);
    try {
      const res = await api.post('/pharmacist/patients/lookup', { query: healthId.trim().toUpperCase() });
      setPatient(res.data.patient);
      setStep(2);
      toast.success('Patient verified.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function verifyPrescription(e: React.FormEvent) {
    e.preventDefault();
    if (!rxNo.trim()) return;
    setBusy(true);
    try {
      const res = await api.post('/pharmacist/prescriptions/verify', { prescriptionNo: rxNo.trim().toUpperCase(), healthId: patient.health_id });
      setRx(res.data.prescription);
      const init: Record<string, { quantity: string; instructions: string }> = {};
      res.data.prescription.items.forEach((it: RxItem) => {
        init[it.medicine] = { quantity: '', instructions: `${it.dosage} ${it.frequency}`.trim() };
      });
      setSelected(init);
      setStep(3);
      toast.success('Prescription verified.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function dispense() {
    const meds = Object.entries(selected).filter(([name]) => name.trim());
    if (meds.length === 0) {
      toast.error('Select at least one medicine.');
      return;
    }
    if (meds.some(([, v]) => !v.quantity)) {
      toast.error('Enter a quantity for each medicine.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/pharmacist/dispense', {
        prescriptionNo: rxNo.trim().toUpperCase(),
        healthId: patient.health_id,
        medicines: meds.map(([name, v]) => ({ name, quantity: v.quantity, doseInstructions: v.instructions })),
      });
      setStep(4);
      toast.success('Medicine dispensed successfully.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const steps = ['Verify patient', 'Verify prescription', 'Dispense', 'Done'];

  return (
    <div>
      <PageHeader title="Dispense Medicine" subtitle="Verify the patient, check the prescription, then dispense" icon={<Pill className="h-5 w-5" />} />

      <div className="flex gap-1 bg-neutral2-100 p-1 rounded-xl w-fit mb-6">
        {steps.map((s, i) => (
          <span key={s} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap ${step === i + 1 ? 'bg-white text-medical-700 shadow-sm' : step > i + 1 ? 'text-emerald-600' : 'text-neutral2-400'}`}>
            {step > i + 1 ? <CheckCircle2 className="h-4 w-4" /> : <span className={`h-4 w-4 rounded-full flex items-center justify-center text-[10px] font-bold ${step === i + 1 ? 'bg-medical-700 text-white' : 'bg-neutral2-200'}`}>{i + 1}</span>}
            {s}
          </span>
        ))}
      </div>

      <div className="max-w-3xl">
        {step === 1 && (
          <Card>
            <p className="text-sm font-bold text-neutral2-900 mb-1">Step 1 — Verify the patient</p>
            <p className="text-xs text-neutral2-500 mb-4">Ask for the patient's Health Card or Health ID.</p>
            <form onSubmit={lookupPatient} className="space-y-4">
              <Input label="Health ID" placeholder="OSH-IND-A1B2C3D4" className="font-mono" value={healthId} onChange={(e) => setHealthId(e.target.value)} required />
              <Button type="submit" loading={busy} full><Search className="h-4 w-4" /> Verify patient</Button>
            </form>
          </Card>
        )}

        {step === 2 && patient && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="mb-4 bg-gradient-to-br from-medical-50 to-teal2-50 border-medical-200">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-white text-medical-600 flex items-center justify-center"><BadgeCheck className="h-6 w-6" /></div>
                <div>
                  <p className="text-base font-extrabold text-neutral2-900">{patient.full_name}</p>
                  <p className="font-mono text-xs text-medical-700">{patient.health_id}</p>
                </div>
                <Badge tone={patient.id_status === 'active' ? 'green' : 'red'} className="ml-auto">{patient.id_status}</Badge>
              </div>
            </Card>

            <Card>
              <p className="text-sm font-bold text-neutral2-900 mb-1">Step 2 — Verify the prescription</p>
              <p className="text-xs text-neutral2-500 mb-4">Enter the prescription number printed on the doctor's prescription.</p>
              <form onSubmit={verifyPrescription} className="space-y-4">
                <Input label="Prescription number" placeholder="e.g. RX-000042" className="font-mono uppercase" value={rxNo} onChange={(e) => setRxNo(e.target.value)} required />
                <Button type="submit" loading={busy} full><ClipboardList className="h-4 w-4" /> Verify prescription</Button>
                <button type="button" onClick={() => setStep(1)} className="w-full text-center text-sm font-semibold text-neutral2-500 hover:text-neutral2-700">Back</button>
              </form>
            </Card>
          </motion.div>
        )}

        {step === 3 && rx && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-sm font-bold text-medical-700">{rx.prescriptionNo}</p>
                <Badge tone="green"><ShieldCheck className="h-3 w-3" /> Verified</Badge>
              </div>
              <p className="text-xs text-neutral2-500 mt-1">Dr. {rx.doctorName} · issued {formatDate(rx.issuedAt)}{rx.validUntil ? ` · valid until ${formatDate(rx.validUntil)}` : ''}</p>
              {rx.diagnosis && <p className="text-sm text-neutral2-700 mt-1"><span className="font-semibold">Diagnosis:</span> {rx.diagnosis}</p>}
            </Card>

            <Card>
              <p className="text-sm font-bold text-neutral2-900 mb-3">Step 3 — Select medicines & quantities</p>
              <div className="space-y-3">
                {rx.items.map((it: RxItem) => {
                  const sel = selected[it.medicine];
                  return (
                    <div key={it.medicine} className="rounded-xl border border-neutral2-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-neutral2-900">{it.medicine}</p>
                          <p className="text-xs text-neutral2-500">{it.dosage} · {it.frequency}{it.duration ? ` · ${it.duration}` : ''}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!sel}
                          onChange={(e) => {
                            setSelected((s) => {
                              const next = { ...s };
                              if (e.target.checked) next[it.medicine] = { quantity: '', instructions: `${it.dosage} ${it.frequency}`.trim() };
                              else delete next[it.medicine];
                              return next;
                            });
                          }}
                          className="h-4 w-4 accent-medical-700"
                        />
                      </div>
                      {sel && (
                        <div className="mt-3 grid sm:grid-cols-2 gap-3">
                          <Input placeholder="Quantity, e.g. 30" value={sel.quantity} onChange={(e) => setSelected((s) => ({ ...s, [it.medicine]: { ...s[it.medicine], quantity: e.target.value } }))} />
                          <Input placeholder="Instructions" value={sel.instructions} onChange={(e) => setSelected((s) => ({ ...s, [it.medicine]: { ...s[it.medicine], instructions: e.target.value } }))} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                <Button variant="success" loading={busy} onClick={dispense} full><Pill className="h-4 w-4" /> Dispense selected medicines</Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
            <Card className="text-center py-10">
              <div className="mx-auto h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-neutral2-900">Dispensed successfully</h3>
              <p className="text-sm text-neutral2-500 mt-1">
                {Object.keys(selected).filter((k) => selected[k]).length} medicine(s) recorded for {patient.full_name} · {rxNo.toUpperCase()}
              </p>
              <p className="text-xs text-neutral2-400 mt-1">The patient and prescribing doctor were notified. {formatDateTime(new Date().toISOString())}</p>
              <Button className="mt-6" onClick={() => { setStep(1); setPatient(null); setRx(null); setRxNo(''); setHealthId(''); setSelected({}); }}>
                Dispense another
              </Button>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
