import { useState, FormEvent, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HeartPulse, ArrowRight, ArrowLeft, ShieldCheck, Smartphone, IdCard, ScanLine, CheckCircle2, User } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input, Select, TextArea } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { generateHealthId } from '../../lib/demo';

const STEPS = ['Create account', 'Health details', 'Verify OTP', 'Identity check'];

export default function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState('');
  const [debugOtp, setDebugOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [issueState, setIssueState] = useState<'scanning' | 'checked' | 'issued'>('scanning');
  const [issuedHealthId, setIssuedHealthId] = useState('');

  const [form, setForm] = useState({
    fullName: '', dob: '', gender: '', mobile: '', email: '', password: '',
    bloodGroup: '', emergencyName: '', emergencyPhone: '', address: '', identityNumber: '',
  });
  const [otp, setOtp] = useState('');
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function nextStep() {
    if (step === 0) {
      if (form.fullName.trim().length < 2) return toast.error('Enter your full name.');
      if (form.mobile.length !== 10) return toast.error('Enter a valid 10-digit mobile number.');
      if (form.password.length < 6) return toast.error('Password must be at least 6 characters.');
      setVerifying(true);
      try {
        const res = await api.post('/auth/register', {
          fullName: form.fullName, dob: form.dob, gender: form.gender, mobile: form.mobile,
          email: form.email, password: form.password, bloodGroup: form.bloodGroup,
          emergencyName: form.emergencyName, emergencyPhone: form.emergencyPhone, address: form.address,
        });
        setUserId(res.data.userId);
        setDebugOtp(res.data.debugOtp ?? '');
        toast.success('Account created! An OTP was sent to your mobile.');
        setStep(1);
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setVerifying(false);
      }
    } else if (step === 1) {
      if (form.identityNumber.replace(/\D/g, '').length < 10) return toast.error('Enter a valid 12-digit identity number (simulated Aadhaar).');
      setStep(2);
    } else if (step === 2) {
      if (otp.length !== 6) return toast.error('Enter the 6-digit OTP.');
      setVerifying(true);
      try {
        await api.post('/auth/verify-otp', { mobile: form.mobile, purpose: 'register', otp });
        toast.success('Mobile verified!');
        setStep(3);
        setIssueState('scanning');
        // identity verification
        setTimeout(async () => {
          try {
            const res = await api.post('/auth/identity/verify', { userId, identityNumber: form.identityNumber, requestedHealthId: generateHealthId() });
            setIssuedHealthId(res.data.healthId);
            setIssueState('checked');
            setTimeout(() => setIssueState('issued'), 900);
          } catch (e) {
            toast.error(errorMessage(e));
            setIssueState('scanning');
          }
        }, 1400);
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setVerifying(false);
      }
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

        {/* Stepper */}
        <div className="flex items-center justify-between mb-6 px-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${i < step ? 'bg-emerald-500 text-white' : i === step ? 'bg-white text-medical-800' : 'bg-white/15 text-white/50'}`}>
                  {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </div>
                <span className={`text-[10px] mt-1.5 whitespace-nowrap ${i === step ? 'text-white font-bold' : 'text-white/50'}`}>{s}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-2 mb-5 ${i < step ? 'bg-emerald-500' : 'bg-white/15'}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            <Card className="p-8">
              {step === 0 && (
                <div className="space-y-4">
                  <StepTitle icon={<User className="h-5 w-5" />} title="Create your account" sub="Your details are private and verified securely." />
                  <Input label="Full name" placeholder="e.g. Aarav Sharma" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Date of birth" type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} />
                    <Select label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                      <option value="">Select</option><option>Male</option><option>Female</option><option>Other</option>
                    </Select>
                  </div>
                  <Input label="Mobile number" icon={<Smartphone className="h-4 w-4" />} placeholder="10-digit mobile" value={form.mobile} onChange={(e) => set('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                  <Input label="Email (optional)" type="email" placeholder="you@example.com" value={form.email} onChange={(e) => set('email', e.target.value)} />
                  <Input label="Password" type="password" placeholder="At least 6 characters" value={form.password} onChange={(e) => set('password', e.target.value)} />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <StepTitle icon={<IdCard className="h-5 w-5" />} title="Health & emergency details" sub="This powers your Health Card and emergency profile." />
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="Blood group" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>
                      <option value="">Select</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => <option key={b}>{b}</option>)}
                    </Select>
                    <Input label="Emergency contact name" placeholder="e.g. Neha Sharma" value={form.emergencyName} onChange={(e) => set('emergencyName', e.target.value)} />
                  </div>
                  <Input label="Emergency contact phone" placeholder="10-digit" value={form.emergencyPhone} onChange={(e) => set('emergencyPhone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                  <TextArea label="Address (city, state)" placeholder="e.g. Mumbai, Maharashtra" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} />
                  <div className="rounded-xl bg-medical-50 border border-medical-200 p-4">
                    <p className="text-sm font-bold text-medical-800 flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Identity verification (simulated)</p>
                    <p className="text-xs text-medical-700/80 mt-1">Enter a 12-digit identity number. For the prototype we simulate the national identity check. The full number is <b>never stored</b> — only a masked reference.</p>
                    <Input label="Identity number (simulated)" className="mt-3" placeholder="12-digit number" value={form.identityNumber} onChange={(e) => set('identityNumber', e.target.value.replace(/\D/g, '').slice(0, 12))} />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <StepTitle icon={<Smartphone className="h-5 w-5" />} title="Verify your mobile" sub={`A 6-digit OTP was sent to ${form.mobile}.`} />
                  <Input label="One-time password (OTP)" placeholder="••••••" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                  {debugOtp && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm">
                      <p className="font-bold text-amber-800">Prototype OTP mode</p>
                      <p className="text-amber-700 mt-0.5">Your OTP is: <span className="font-mono font-extrabold tracking-widest">{debugOtp}</span></p>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="text-center py-4">
                  <StepTitle icon={<ScanLine className="h-5 w-5" />} title="Issuing your Health ID" sub="Verifying identity and checking for duplicates…" center />
                  <div className="mt-8 flex justify-center">
                    {issueState === 'scanning' && <ScanningAnimation />}
                    {issueState === 'checked' && <PulseCheck label="Identity verified · no duplicates" />}
                    {issueState === 'issued' && (
                      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
                        <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3"><CheckCircle2 className="h-9 w-9" /></div>
                        <p className="text-xs text-neutral2-500 font-medium">Your Health ID</p>
                        <p className="mt-1 text-2xl font-mono font-extrabold text-medical-800 tracking-wider">{issuedHealthId}</p>
                        <p className="mt-2 text-sm text-neutral2-500 max-w-xs mx-auto">Your digital Health Card is ready. Sign in to view it.</p>
                        <Button className="mt-6" size="lg" onClick={() => navigate('/auth/login')}>Go to Sign in <ArrowRight className="h-4 w-4" /></Button>
                      </motion.div>
                    )}
                  </div>
                </div>
              )}

              {step < 3 && (
                <div className="mt-6 flex items-center justify-between gap-3">
                  <Button type="button" variant="ghost" onClick={() => (step === 0 ? navigate('/auth/login') : setStep(step - 1))}>
                    <ArrowLeft className="h-4 w-4" /> {step === 0 ? 'Sign in instead' : 'Back'}
                  </Button>
                  <Button type="button" onClick={nextStep} loading={verifying} disabled={issueState !== 'scanning' && step === 3}>
                    {step === 2 ? 'Verify OTP' : 'Continue'} <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </Card>
          </motion.div>
        </AnimatePresence>

        <p className="mt-4 text-center text-[11px] text-white/50">
          One Health ID per citizen. Duplicate registration is prevented automatically.
        </p>
      </div>
    </div>
  );
}

function StepTitle({ icon, title, sub, center }: { icon: React.ReactNode; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={`${center ? 'text-center' : ''}`}>
      <div className={`h-10 w-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center ${center ? 'mx-auto mb-3' : 'mb-2'}`}>{icon}</div>
      <h1 className="text-lg font-extrabold text-neutral2-900">{title}</h1>
      {sub && <p className="text-sm text-neutral2-500 mt-0.5">{sub}</p>}
    </div>
  );
}

function ScanningAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center">
      <div className="relative h-32 w-32 rounded-2xl bg-neutral2-100 overflow-hidden">
        <div className="absolute inset-2 rounded-xl border-2 border-dashed border-medical-400" />
        <motion.div
          className="absolute inset-x-3 h-1 rounded-full bg-medical-500 shadow-[0_0_12px_2px_rgba(51,141,255,0.6)]"
          animate={{ top: ['8%', '88%', '8%'] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <IdCard className="h-10 w-10 text-medical-300" />
        </div>
      </div>
      <p className="mt-4 text-sm text-neutral2-500 font-medium">Verifying identity reference…</p>
      <p className="text-xs text-neutral2-400 mt-1">Masking identity number · checking duplicate IDs</p>
    </motion.div>
  );
}

function PulseCheck({ label }: { label: string }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center">
      <div className="relative">
        <span className="absolute inset-0 rounded-full bg-emerald-400 animate-pulse-ring" />
        <div className="relative h-16 w-16 rounded-full bg-emerald-500 text-white flex items-center justify-center"><CheckCircle2 className="h-8 w-8" /></div>
      </div>
      <p className="mt-4 text-sm font-bold text-emerald-700">{label}</p>
      <p className="text-xs text-neutral2-400 mt-1">Assigning a unique non-sequential Health ID…</p>
    </motion.div>
  );
}
