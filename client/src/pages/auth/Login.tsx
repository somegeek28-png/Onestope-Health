import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HeartPulse, Lock, Smartphone, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { errorMessage } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';

const DEMO_ACCOUNTS = [
  { label: 'Patient', mobile: '9910000001', desc: 'Aarav Sharma' },
  { label: 'Doctor', mobile: '9920000001', desc: 'Dr. Meera Nair' },
  { label: 'Pharmacist', mobile: '9930000001', desc: 'Rohan Gupta' },
  { label: 'Admin', mobile: '9900000000', desc: 'Health Admin' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(mobile, password);
      toast.success(`Welcome back, ${user.fullName}!`);
      const dest = user.role === 'doctor' ? '/app/patients' : user.role === 'pharmacist' ? '/app/dispense' : user.role === 'admin' ? '/app/dashboard' : '/app/dashboard';
      navigate(dest);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-950 via-medical-900 to-teal2-800 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0, transparent 35%)' }} />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2.5 justify-center mb-6">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal2-400 to-medical-400 flex items-center justify-center text-white"><HeartPulse className="h-5 w-5" /></div>
          <div className="text-white"><p className="font-extrabold leading-none tracking-tight">ONESTOP</p><p className="text-[10px] font-bold tracking-[0.2em] text-teal2-300">HEALTH</p></div>
        </Link>
        <Card className="p-8">
          <div className="text-center mb-6">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center mb-3"><LogIn className="h-6 w-6" /></div>
            <h1 className="text-xl font-extrabold text-neutral2-900">Sign in</h1>
            <p className="text-sm text-neutral2-500 mt-1">Use your registered mobile and password.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Mobile number" icon={<Smartphone className="h-4 w-4" />} placeholder="10-digit mobile" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} required />
            <Input label="Password" type="password" icon={<Lock className="h-4 w-4" />} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" full loading={loading}>Sign in</Button>
          </form>
          <p className="text-sm text-center text-neutral2-500 mt-5">
            New to ONESTOP?{' '}
            <Link to="/auth/register" className="font-bold text-medical-700 hover:underline">Get Your Health ID</Link>
          </p>
        </Card>

        <div className="mt-5 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur">
          <p className="text-xs font-bold text-white/70 flex items-center gap-1.5 mb-3"><Sparkles className="h-3.5 w-3.5 text-teal2-300" /> Demo accounts — tap to fill (password: demo123)</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.label}
                onClick={() => { setMobile(a.mobile); setPassword('demo123'); }}
                className="text-left bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-3 py-2.5 transition-colors"
              >
                <p className="text-sm font-bold text-white">{a.label}</p>
                <p className="text-[11px] text-white/50">{a.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
