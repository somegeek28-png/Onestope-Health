import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HeartPulse, Stethoscope, Pill, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';

export default function RegisterProfessional() {
  const navigate = useNavigate();
  const toast = useToast();
  const [role, setRole] = useState<'doctor' | 'pharmacist'>('doctor');
  const [step, setStep] = useState(0);
  const [debugOtp, setDebugOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '', mobile: '', email: '', password: '', licenseNumber: '',
    specialty: '', organization: '', pharmacyName: '', contact: '', city: '',
  });
  const [otp, setOtp] = useState('');
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/register-professional', { role, ...form });
      setDebugOtp(res.data.debugOtp ?? '');
      setStep(1);
      toast.success('Profile submitted for verification! An OTP was sent to your mobile.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/verify-otp', { mobile: form.mobile, purpose: 'register', otp });
      toast.success('Mobile verified! Our admin team will review your credentials.');
      navigate('/auth/login');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-950 via-medical-900 to-teal2-800 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0, transparent 35%)' }} />
      <div className="w-full max-w-lg relative py-8">
        <Link to="/" className="flex items-center gap-2.5 justify-center mb-6">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal2-400 to-medical-400 flex items-center justify-center text-white"><HeartPulse className="h-5 w-5" /></div>
          <div className="text-white"><p className="font-extrabold leading-none tracking-tight">ONESTOP</p><p className="text-[10px] font-bold tracking-[0.2em] text-teal2-300">HEALTH</p></div>
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-8">
            {step === 0 && (
              <form onSubmit={submit} className="space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center">{role === 'doctor' ? <Stethoscope className="h-5 w-5" /> : <Pill className="h-5 w-5" />}</div>
                  <div>
                    <h1 className="text-lg font-extrabold text-neutral2-900">Join as {role}</h1>
                    <p className="text-sm text-neutral2-500">Your credentials require admin verification.</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['doctor', 'pharmacist'] as const).map((r) => (
                    <button type="button" key={r} onClick={() => setRole(r)} className={`rounded-xl border-2 px-4 py-3 text-left transition-all ${role === r ? 'border-medical-500 bg-medical-50' : 'border-neutral2-200 hover:border-neutral2-300'}`}>
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center mb-1.5 ${role === r ? 'bg-medical-600 text-white' : 'bg-neutral2-100 text-neutral2-400'}`}>
                        {r === 'doctor' ? <Stethoscope className="h-4 w-4" /> : <Pill className="h-4 w-4" />}
                      </div>
                      <p className="text-sm font-bold text-neutral2-900 capitalize">{r}</p>
                      <p className="text-[11px] text-neutral2-400">{r === 'doctor' ? 'Medical license' : 'Pharmacy license'}</p>
                    </button>
                  ))}
                </div>

                <Input label="Full name" placeholder={role === 'doctor' ? 'e.g. Dr. Meera Nair' : 'e.g. Rohan Gupta'} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Mobile" placeholder="10-digit" value={form.mobile} onChange={(e) => set('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))} required />
                  <Input label="Email (optional)" type="email" placeholder="you@clinic.com" value={form.email} onChange={(e) => set('email', e.target.value)} />
                </div>
                <Input label="Password" type="password" placeholder="At least 6 characters" value={form.password} onChange={(e) => set('password', e.target.value)} required />

                <div className="rounded-xl bg-neutral2-50 border border-neutral2-200 p-4 space-y-3">
                  <p className="text-sm font-bold text-neutral2-800 flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-medical-600" /> Credentials</p>
                  {role === 'doctor' ? (
                    <>
                      <Input label="Medical license number" placeholder="e.g. MMC-2015-4481" value={form.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} required />
                      <div className="grid grid-cols-2 gap-3">
                        <Select label="Specialty" value={form.specialty} onChange={(e) => set('specialty', e.target.value)}>
                          <option value="">Select</option>
                          {['Cardiology','Dermatology','Pediatrics','General Physician','Orthopedics','Endocrinology','Neurology','Oncology'].map((s) => <option key={s}>{s}</option>)}
                        </Select>
                        <Input label="City" placeholder="e.g. Mumbai" value={form.city} onChange={(e) => set('city', e.target.value)} />
                      </div>
                      <Input label="Organization / Hospital" placeholder="e.g. Apollo Medicity" value={form.organization} onChange={(e) => set('organization', e.target.value)} />
                    </>
                  ) : (
                    <>
                      <Input label="Pharmacy license number" placeholder="e.g. MAH-PH-4471" value={form.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} required />
                      <Input label="Pharmacy name" placeholder="e.g. City Care Pharmacy" value={form.pharmacyName} onChange={(e) => set('pharmacyName', e.target.value)} required />
                      <Input label="City" placeholder="e.g. Mumbai" value={form.city} onChange={(e) => set('city', e.target.value)} />
                    </>
                  )}
                  <p className="text-[11px] text-neutral2-400">Verification documents are reviewed by admins in this prototype.</p>
                </div>

                <Button type="submit" full loading={loading}>Submit for verification</Button>
              </form>
            )}

            {step === 1 && (
              <form onSubmit={verifyOtp} className="space-y-4">
                <div className="text-center">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center mb-3"><ShieldCheck className="h-6 w-6" /></div>
                  <h1 className="text-lg font-extrabold text-neutral2-900">Verify your mobile</h1>
                  <p className="text-sm text-neutral2-500 mt-1">A 6-digit OTP was sent to {form.mobile}.</p>
                </div>
                <Input label="One-time password" placeholder="••••••" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} required />
                {debugOtp && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm">
                    <p className="font-bold text-amber-800">Prototype OTP mode</p>
                    <p className="text-amber-700 mt-0.5">Your OTP is: <span className="font-mono font-extrabold tracking-widest">{debugOtp}</span></p>
                  </div>
                )}
                <Button type="submit" full loading={loading}>Verify & finish</Button>
                <button type="button" onClick={() => setStep(0)} className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-neutral2-500 hover:text-neutral2-700">
                  <ArrowLeft className="h-4 w-4" /> Back to details
                </button>
              </form>
            )}
          </Card>

          <p className="mt-4 text-center text-sm text-white/60">
            Already registered? <Link to="/auth/login" className="font-bold text-teal2-300 hover:underline">Sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
