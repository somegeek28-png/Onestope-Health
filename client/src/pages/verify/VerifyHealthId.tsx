import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ShieldCheck, XCircle, ScanLine, CheckCircle2, HeartPulse, FileQuestion } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export default function VerifyHealthId() {
  const [healthId, setHealthId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'healthId' | 'qr'>('healthId');
  const [qrToken, setQrToken] = useState('');

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      if (mode === 'healthId') {
        const res = await api.get('/public/verify/health-id', { params: { healthId } });
        setResult(res.data);
      } else {
        const res = await api.get('/public/verify/qr', { params: { token: qrToken } });
        setResult(res.data);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-950 via-medical-900 to-teal2-800 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0, transparent 35%)' }} />
      <div className="w-full max-w-md relative py-8">
        <Link to="/" className="flex items-center gap-2.5 justify-center mb-6">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal2-400 to-medical-400 flex items-center justify-center text-white"><HeartPulse className="h-5 w-5" /></div>
          <div className="text-white"><p className="font-extrabold leading-none tracking-tight">ONESTOP</p><p className="text-[10px] font-bold tracking-[0.2em] text-teal2-300">HEALTH</p></div>
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-8">
            <div className="text-center mb-6">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center mb-3"><ShieldCheck className="h-6 w-6" /></div>
              <h1 className="text-xl font-extrabold text-neutral2-900">Verify a Health ID</h1>
              <p className="text-sm text-neutral2-500 mt-1">Confirm a citizen's Health ID is genuine and active.</p>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-5">
              <ModeBtn active={mode === 'healthId'} onClick={() => setMode('healthId')} icon={<Search className="h-4 w-4" />} label="Health ID" />
              <ModeBtn active={mode === 'qr'} onClick={() => setMode('qr')} icon={<ScanLine className="h-4 w-4" />} label="QR Token" />
            </div>

            <form onSubmit={verify} className="space-y-4">
              {mode === 'healthId' ? (
                <input
                  value={healthId}
                  onChange={(e) => setHealthId(e.target.value.toUpperCase())}
                  placeholder="OSH-IND-XXXXXXXX"
                  className="w-full rounded-xl border border-neutral2-300 px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
                />
              ) : (
                <textarea
                  value={qrToken}
                  onChange={(e) => setQrToken(e.target.value.trim())}
                  placeholder="Paste the secure QR token from a Health Card"
                  rows={3}
                  className="w-full rounded-xl border border-neutral2-300 px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
                />
              )}
              <Button type="submit" full loading={loading} size="lg">Verify</Button>
            </form>

            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center"><CheckCircle2 className="h-5 w-5" /></div>
                  <div>
                    <p className="font-extrabold text-emerald-800">Verified</p>
                    <p className="text-xs text-emerald-700">This Health ID is genuine and active.</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <Row label="Holder" value={result.name} />
                  <Row label="Health ID" value={result.healthId} mono />
                  <Row label="Blood group" value={result.bloodGroup ?? '—'} />
                  <Row label="Status" value={result.idStatus} />
                </div>
              </motion.div>
            )}

            {error && (
              <div className="mt-6 rounded-2xl bg-red-50 border border-red-200 p-5 flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-800">Not verified</p>
                  <p className="text-sm text-red-700 mt-0.5">{error}</p>
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><FileQuestion className="h-3 w-3" /> Invalid or expired IDs and QR tokens are rejected securely.</p>
                </div>
              </div>
            )}
          </Card>

          <p className="mt-4 text-center text-[11px] text-white/50">
            Verification returns identity confirmation only — never medical records.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function ModeBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all ${active ? 'border-medical-500 bg-medical-50 text-medical-700' : 'border-neutral2-200 text-neutral2-400 hover:border-neutral2-300'}`}>
      {icon} {label}
    </button>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-neutral2-500">{label}</span>
      <span className={`font-bold text-neutral2-900 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
