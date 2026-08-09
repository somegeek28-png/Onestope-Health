import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HeartPulse, ShieldCheck, ScanLine, Stethoscope, Pill, Building2, Sparkles,
  ArrowRight, CheckCircle2, ChevronDown, Menu, X, Smartphone, IdCard,
  CalendarCheck, Database, Lock, Activity, MapPin, Clock, Phone, AlertTriangle, FileText, Hospital, UserCheck, Timer, FileSearch,
} from 'lucide-react';
import api from '../../lib/api';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };

export default function Landing() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/public/stats').then((r) => setStats(r.data.stats)).catch(() => {});
  }, []);

  const nav = (
    <div className="flex items-center gap-1">
      <NavLinkItem to="/doctors">Find Doctors</NavLinkItem>
      <NavLinkItem to="/verify">Verify Health ID</NavLinkItem>
      <Link to="/auth/login" className="px-4 py-2 rounded-xl text-sm font-semibold text-medical-700 hover:bg-medical-50 transition-colors">Sign in</Link>
      <Link to="/auth/register" className="px-4 py-2 rounded-xl text-sm font-bold bg-medical-700 text-white hover:bg-medical-800 transition-colors shadow-sm shadow-medical-900/20">Get Your Health ID</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-lg border-b border-neutral2-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-medical-600 to-teal2-500 flex items-center justify-center text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-neutral2-900 leading-none">ONESTOP</p>
              <p className="text-[10px] font-bold tracking-[0.2em] text-medical-600">HEALTH</p>
            </div>
          </Link>
          <div className="hidden lg:block">{nav}</div>
          <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2 rounded-lg hover:bg-neutral2-100">
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && <div className="lg:hidden border-t border-neutral2-100 px-4 py-3 flex flex-col gap-1 bg-white">{nav}</div>}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-medical-950 via-medical-900 to-teal2-800 text-white">
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(255,255,255,0.18) 0, transparent 35%), radial-gradient(circle at 85% 75%, rgba(45,212,191,0.25) 0, transparent 40%)' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div variants={stagger} initial="hidden" animate="show">
              <motion.div variants={fadeUp} className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-sm font-medium backdrop-blur">
                <Sparkles className="h-4 w-4 text-teal2-300" />
                One Health ID. One Complete Health Journey.
              </motion.div>
              <motion.h1 variants={fadeUp} className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05]">
                Your Health.<br />
                <span className="bg-gradient-to-r from-teal2-300 to-medical-300 bg-clip-text text-transparent">One ID.</span>{' '}
                One Lifetime Record.
              </motion.h1>
              <motion.p variants={fadeUp} className="mt-6 text-lg text-white/75 max-w-xl">
                A secure digital Health Card for every citizen — connecting your vaccinations, consultations, medicines, lab reports and emergency profile under a single verified identity.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => navigate('/auth/register')} className="inline-flex items-center gap-2 bg-teal2-500 hover:bg-teal2-400 text-white font-bold px-6 py-3.5 rounded-2xl transition-all shadow-lg shadow-teal2-900/30">
                  <IdCard className="h-5 w-5" /> Get Your Health ID
                </button>
                <button onClick={() => navigate('/verify')} className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 font-bold px-6 py-3.5 rounded-2xl transition-all backdrop-blur">
                  <ScanLine className="h-5 w-5" /> Verify Health ID
                </button>
                <button onClick={() => navigate('/auth/login')} className="inline-flex items-center gap-2 font-bold px-6 py-3.5 rounded-2xl text-teal2-200 hover:text-white transition-colors">
                  Explore ONESTOP AI <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
              <motion.div variants={fadeUp} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/60">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-teal2-300" /> Consent-based access</span>
                <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-teal2-300" /> Secure QR tokens</span>
                <span className="inline-flex items-center gap-1.5"><Database className="h-4 w-4 text-teal2-300" /> Lifetime records</span>
              </motion.div>
            </motion.div>

            <motion.div variants={fadeUp} initial="hidden" animate="show" className="relative">
              <div className="relative mx-auto max-w-md">
                <div className="absolute -inset-6 bg-gradient-to-br from-teal2-400/20 to-medical-400/10 rounded-[2.5rem] blur-2xl" />
                <motion.div initial={{ rotateY: -12, rotateX: 6 }} animate={{ rotateY: 0, rotateX: 0 }} transition={{ duration: 0.9 }} className="relative bg-gradient-to-br from-white to-neutral2-100 rounded-3xl shadow-2xl p-6 text-neutral2-900">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-medical-700 text-white flex items-center justify-center"><HeartPulse className="h-4 w-4" /></div>
                      <p className="text-xs font-extrabold tracking-wide">ONESTOP HEALTH</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5"><ShieldCheck className="h-3 w-3" /> VERIFIED</span>
                  </div>
                  <div className="mt-5 flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-medical-600 to-teal2-500 text-white flex items-center justify-center text-xl font-extrabold">AS</div>
                    <div>
                      <p className="text-lg font-extrabold">Aarav Sharma</p>
                      <p className="font-mono text-sm text-neutral2-500 tracking-wider">OSH-IND-A1B2C3D4</p>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-neutral2-50 rounded-xl p-3"><p className="text-[10px] text-neutral2-400 uppercase font-semibold">DOB</p><p className="font-bold">15 Apr 1992</p></div>
                    <div className="bg-teal2-50 rounded-xl p-3"><p className="text-[10px] text-neutral2-400 uppercase font-semibold">Blood</p><p className="font-bold text-teal2-700">O+</p></div>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 font-semibold"><AlertTriangle className="h-3 w-3" /> Penicillin</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-medical-50 text-medical-700 border border-medical-200 px-2 py-0.5 font-semibold"><Pill className="h-3 w-3" /> 2 Active Meds</span>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    <div className="h-20 w-20 rounded-xl bg-white border border-neutral2-200 p-2 flex items-center justify-center">
                      <div className="w-full h-full bg-[radial-gradient(circle,rgb(26,109,245)_1.4px,transparent_1.4px)] bg-[length:8px_8px] opacity-70 rounded" />
                    </div>
                    <div className="space-y-1.5 text-right">
                      <p className="text-[10px] text-neutral2-400 font-medium">Secure token only</p>
                      <p className="text-[10px] text-neutral2-400 font-medium">No medical data in QR</p>
                    </div>
                  </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className="absolute -right-4 top-6 hidden sm:block">
                  <div className="bg-white rounded-2xl shadow-lift border border-neutral2-100 p-3 flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CalendarCheck className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold">Vaccination recorded</p><p className="text-[10px] text-neutral2-400">COVID-19 · Dose 2</p></div>
                  </div>
                </motion.div>
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }} className="absolute -left-4 bottom-10 hidden sm:block">
                  <div className="bg-white rounded-2xl shadow-lift border border-neutral2-100 p-3 flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center"><ShieldCheck className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold">Dr. Meera Nair</p><p className="text-[10px] text-neutral2-400">Access granted · 24h</p></div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-black/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
            <StatCell label="Citizens Covered" value={stats?.citizensCovered} format={(n) => `${(n / 1000).toFixed(0)}K+`} />
            <StatCell label="Health IDs Issued" value={stats?.healthIdsIssued} format={(n) => `${(n / 1000).toFixed(0)}K+`} />
            <StatCell label="Records Connected" value={stats?.recordsConnected} format={(n) => `${(n / 1000).toFixed(0)}K+`} />
            <StatCell label="Verified Professionals" value={stats?.verifiedProfessionals} format={(n) => `${(n / 1000).toFixed(1)}K+`} />
            <StatCell label="Partner Hospitals" value={stats?.partnerHospitals} format={(n) => `${n}+`} />
            <StatCell label="Avg. API Response" value={stats?.avgResponseMs} format={(n) => `${n}ms`} />
          </div>
          <p className="max-w-7xl mx-auto px-4 sm:px-6 pb-2 text-[10px] text-white/40 text-center">Fictional demonstration statistics.</p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 lg:py-24 bg-neutral2-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading eyebrow="How it works" title="From registration to your lifetime record in minutes" subtitle="A simple, secure journey for every citizen." />
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            <StepCard n="01" icon={<Smartphone className="h-6 w-6" />} title="Register & verify" text="Register with your mobile, verify with a one-time OTP and a simulated identity check." />
            <StepCard n="02" icon={<IdCard className="h-6 w-6" />} title="Get your Health ID" text="Receive your unique non-sequential ID like OSH-IND-A1B2C3D4 and your digital Health Card with QR." />
            <StepCard n="03" icon={<Database className="h-6 w-6" />} title="Connect your records" text="Authorized doctors, labs and pharmacies add your consultations, tests, medicines and vaccines." />
            <StepCard n="04" icon={<ShieldCheck className="h-6 w-6" />} title="You stay in control" text="Approve, deny or revoke access anytime. Every access is audited in your privacy center." />
          </div>
        </div>
      </section>

      {/* Patients */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <SectionHeading eyebrow="For Patients" title="Your complete health story, finally in one place" left />
            <ul className="mt-8 space-y-4">
              <CheckItem text="Digital Health Card with secure QR — no card to lose, always with you." />
              <CheckItem text="Searchable medical timeline: consultations, medicines, vaccines, surgeries, lab reports." />
              <CheckItem text="Emergency profile with blood group, allergies and active medications for critical moments." />
              <CheckItem text="Full control over who accesses your records, and a complete audit trail." />
              <CheckItem text="ONESTOP AI answers questions about your records using authorized data only." />
            </ul>
            <Link to="/auth/register" className="mt-8 inline-flex items-center gap-2 text-medical-700 font-bold hover:text-medical-800">
              Get Your Health ID <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative">
            <div className="bg-neutral2-50 rounded-3xl border border-neutral2-200 p-6 shadow-soft">
              <div className="flex items-center justify-between mb-5">
                <p className="text-sm font-bold text-neutral2-900">Medical Timeline</p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-medical-700 bg-medical-50 rounded-full px-2.5 py-1"><FileSearch className="h-3.5 w-3.5" /> 25 records</span>
              </div>
              <div className="space-y-3">
                <MiniTimeline icon={<Stethoscope className="h-4 w-4" />} title="Cardiology follow-up" sub="Dr. Meera Nair · Jun 2023" tone="bg-medical-50 text-medical-600" />
                <MiniTimeline icon={<TestTubeIcon />} title="Lipid Profile" sub="Apollo Diagnostics · Jun 2023" tone="bg-cyan-50 text-cyan-600" status="Abnormal" />
                <MiniTimeline icon={<SyringeIcon />} title="Influenza (Seasonal)" sub="City Care Clinic · Nov 2023" tone="bg-emerald-50 text-emerald-600" />
                <MiniTimeline icon={<PillIcon />} title="Amlodipine 5mg" sub="Active · Once daily" tone="bg-violet-50 text-violet-600" status="Active" />
                <MiniTimeline icon={<HospitalIcon />} title="Appendectomy" sub="Apollo Medicity · May 2018" tone="bg-amber-50 text-amber-600" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Doctors */}
      <section className="py-20 lg:py-24 bg-medical-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
              <div className="flex items-center justify-between mb-5">
                <p className="text-sm font-bold">Doctor Workflow</p>
                <span className="text-xs text-white/50">Consent-first</span>
              </div>
              <div className="space-y-2.5">
                <FlowStep n={1} text="Verify the patient's Health ID or QR" />
                <FlowStep n={2} text="Request consent for specific records" />
                <FlowStep n={3} text="View authorized history & critical alerts" />
                <FlowStep n={4} text="Consultation · diagnosis · prescription" />
                <FlowStep n={5} text="Upload lab reports to the timeline" />
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <SectionHeading eyebrow="For Doctors" title="Verified. Consent-first. Zero paperwork." dark left />
            <ul className="mt-8 space-y-4 text-white/80">
              <CheckItem dark text="Verified doctors only — license-gated access with admin review." />
              <CheckItem dark text="See allergies, critical conditions and current medicines prominently." />
              <CheckItem dark text="One-tap prescriptions and lab uploads that sync to the patient's timeline." />
              <CheckItem dark text="Full audit trail of everything you access." />
            </ul>
          </div>
        </div>
      </section>

      {/* Pharmacies */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <SectionHeading eyebrow="For Pharmacists" title="Verify before you dispense" left />
            <ul className="mt-8 space-y-4">
              <CheckItem text="Verify the patient's identity and the authorization of every prescription." />
              <CheckItem text="Dispense and record medicine, quantity, prescription, doctor, pharmacy and time." />
              <CheckItem text="The patient's medication list updates instantly after dispensing." />
              <CheckItem text="Minimal, purpose-limited patient data — never the full history." />
            </ul>
          </div>
          <div className="bg-neutral2-50 rounded-3xl border border-neutral2-200 p-6 shadow-soft">
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm font-bold text-neutral2-900">Dispense Flow</p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-full px-2.5 py-1"><Pill className="h-3.5 w-3.5" /> Prescription verified</span>
            </div>
            <div className="space-y-3">
              <MiniTimeline icon={<IdCardIcon />} title="Verify patient" sub="Scan QR or enter Health ID" tone="bg-medical-50 text-medical-600" />
              <MiniTimeline icon={<FileTextIcon />} title="Verify prescription" sub="PX-AARAV-240115 · Dr. Meera Nair" tone="bg-blue-50 text-blue-600" status="Valid" />
              <MiniTimeline icon={<PillIcon />} title="Dispense Amlodipine 5mg" sub="Qty 90 · City Care Pharmacy" tone="bg-violet-50 text-violet-600" status="Dispensed" />
            </div>
          </div>
        </div>
      </section>

      {/* ONESTOP AI */}
      <section className="py-20 lg:py-24 bg-gradient-to-br from-teal2-950 via-teal2-900 to-medical-950 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            <div>
              <SectionHeading eyebrow="ONESTOP AI" title="Your records, explained by an AI that follows the rules" dark left />
              <p className="mt-6 text-white/75 text-lg">ONESTOP AI connects through the backend with authorization on every request. It uses controlled tools to read only what you allow — and never invents data.</p>
              <div className="mt-8 flex flex-wrap gap-2">
                {['getPatientProfile', 'getMedicalHistory', 'getCurrentMedications', 'getPrescriptions', 'getVaccinations', 'getSurgeries', 'getLabReports', 'getAllergies', 'getDoctorVisits', 'getEmergencyProfile', 'getAccessHistory', 'checkPatientConsent', 'verifyHealthId', 'findDoctors'].map((t) => (
                  <span key={t} className="text-[11px] font-mono bg-white/10 border border-white/15 rounded-lg px-2.5 py-1">{t}()</span>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-black/20 backdrop-blur overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs text-white/50 font-mono">ONESTOP AI · authorized session</span>
              </div>
              <div className="p-5 space-y-4 text-sm">
                <Bubble from="user">What medicines am I currently taking?</Bubble>
                <Bubble from="ai">Your current medications are: Amlodipine - 5mg Once daily (morning); Metformin - 500mg Twice daily with meals. Always take them exactly as prescribed.<br /><span className="text-[10px] text-white/50">AI guidance does not replace professional medical advice.</span></Bubble>
                <Bubble from="user">When was my last surgery?</Bubble>
                <Bubble from="ai">Your surgical history: Appendectomy - 2018-05-18 (completed). No other surgeries on record.</Bubble>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading eyebrow="Security" title="Security by design, not by afterthought" subtitle="Identity, consent and audit are enforced on the server — never trusted to the client." />
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <SecCard icon={<Lock className="h-5 w-5" />} title="OTP + identity verification" text="Mobile OTP and simulated identity verification. Full identity numbers are never stored — only masked references." />
            <SecCard icon={<ShieldCheck className="h-5 w-5" />} title="Consent-gated records" text="Every record read is checked against active consent server-side. Changing an ID in the URL changes nothing." />
            <SecCard icon={<Database className="h-5 w-5" />} title="Complete audit trail" text="Every login, access, grant, revoke and emergency event is logged and reviewable by the patient." />
            <SecCard icon={<ScanLine className="h-5 w-5" />} title="Secure QR tokens" text="QR codes carry a revocable secure token only — never medical records." />
            <SecCard icon={<UserCheck className="h-5 w-5" />} title="RBAC everywhere" text="Patients, doctors, pharmacists and admins have strictly separated roles and capabilities." />
            <SecCard icon={<Timer className="h-5 w-5" />} title="Temporary access" text="Access grants expire automatically — 30 minutes, 1 hour, 24 hours or a custom window." />
          </div>
        </div>
      </section>

      {/* Emergency */}
      <section className="py-20 lg:py-24 bg-neutral2-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-br from-red-600 to-red-500 text-white p-8 lg:p-12 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff 0, transparent 40%)' }} />
            <div className="relative grid lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-1.5 text-sm font-semibold"><AlertTriangle className="h-4 w-4" /> Emergency Care</div>
                <h3 className="mt-5 text-3xl font-extrabold tracking-tight">Critical information when seconds matter</h3>
                <p className="mt-4 text-red-50/90 max-w-lg">Your emergency profile — blood group, severe allergies, chronic conditions and active medicines — can be accessed by a verified doctor under a strictly logged, 30-minute emergency grant.</p>
                <div className="mt-6 flex flex-wrap gap-4 text-sm">
                  <span className="inline-flex items-center gap-2"><Phone className="h-4 w-4" /> Emergency helpline: 112</span>
                  <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> On the card, always available</span>
                </div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl p-5 backdrop-blur">
                <p className="text-xs font-bold uppercase tracking-wider text-red-100/80 mb-3">Emergency profile preview</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between bg-white/10 rounded-lg px-3 py-2"><span className="text-red-50/70">Blood group</span><span className="font-bold">O+</span></div>
                  <div className="flex justify-between bg-white/10 rounded-lg px-3 py-2"><span className="text-red-50/70">Severe allergy</span><span className="font-bold">Penicillin</span></div>
                  <div className="flex justify-between bg-white/10 rounded-lg px-3 py-2"><span className="text-red-50/70">Condition</span><span className="font-bold">Hypertension</span></div>
                  <div className="flex justify-between bg-white/10 rounded-lg px-3 py-2"><span className="text-red-50/70">Active meds</span><span className="font-bold">Amlodipine, Metformin</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <SectionHeading eyebrow="FAQ" title="Questions, answered" />
          <div className="mt-10 space-y-3">
            {FAQS.map((f, i) => (
              <div key={i} className="rounded-2xl border border-neutral2-200 bg-white overflow-hidden">
                <button onClick={() => setFaqOpen(faqOpen === i ? null : i)} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left">
                  <span className="font-bold text-neutral2-900">{f.q}</span>
                  <ChevronDown className={`h-5 w-5 text-neutral2-400 transition-transform ${faqOpen === i ? 'rotate-180' : ''}`} />
                </button>
                {faqOpen === i && <p className="px-5 pb-5 text-sm text-neutral2-600">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-medical-950 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">One Health ID. One Complete Health Journey.</h2>
          <p className="mt-4 text-white/70 max-w-xl mx-auto">Join the demo — register as a patient, or explore the doctor, pharmacy and admin workspaces.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={() => navigate('/auth/register')} className="inline-flex items-center gap-2 bg-teal2-500 hover:bg-teal2-400 font-bold px-6 py-3.5 rounded-2xl transition-colors">Get Your Health ID</button>
            <Link to="/auth/login" className="inline-flex items-center gap-2 bg-white/10 border border-white/20 hover:bg-white/20 font-bold px-6 py-3.5 rounded-2xl transition-colors">Explore Demo Accounts</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-neutral2-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid md:grid-cols-4 gap-10">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-medical-500 to-teal2-400 flex items-center justify-center"><HeartPulse className="h-5 w-5" /></div>
                <div><p className="font-extrabold leading-none">ONESTOP</p><p className="text-[10px] font-bold tracking-[0.2em] text-teal2-300">HEALTH</p></div>
              </div>
              <p className="mt-4 text-sm text-white/50 max-w-xs">One Health ID. One Complete Health Journey. A hackathon prototype reimagining citizen health identity.</p>
            </div>
            <div><FooterTitle>Product</FooterTitle><FooterLinks links={['Get Your Health ID', 'Verify Health ID', 'Find Doctors', 'ONESTOP AI', 'Privacy Center']} /></div>
            <div><FooterTitle>For Partners</FooterTitle><FooterLinks links={['Doctors', 'Hospitals & Clinics', 'Pharmacies', 'Labs', 'Integration']} /></div>
            <div><FooterTitle>Security</FooterTitle><FooterLinks links={['Consent model', 'Audit logs', 'Identity verification', 'Emergency access', 'Regulatory review']} /></div>
          </div>
          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/40">
            <p>© 2024 ONESTOP HEALTH. Prototype for demonstration only.</p>
            <p>Made for hackathon demonstration.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- helpers ---------- */

function NavLinkItem({ to, children }: { to: string; children: React.ReactNode }) {
  return <Link to={to} className="px-4 py-2 rounded-xl text-sm font-semibold text-neutral2-600 hover:text-medical-700 hover:bg-neutral2-50 transition-colors">{children}</Link>;
}

function SectionHeading({ eyebrow, title, subtitle, dark, left }: { eyebrow: string; title: string; subtitle?: string; dark?: boolean; left?: boolean }) {
  return (
    <div className={`${left ? 'text-left' : 'text-center'} ${dark ? 'text-white' : 'text-neutral2-900'}`}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal2-600">{eyebrow}</p>
      <h2 className={`mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight ${left ? '' : ''}`}>{title}</h2>
      {subtitle && <p className={`mt-4 max-w-xl ${left ? '' : 'mx-auto'} ${dark ? 'text-white/70' : 'text-neutral2-500'}`}>{subtitle}</p>}
    </div>
  );
}

function StatCell({ label, value, format }: { label: string; value?: number; format: (n: number) => string }) {
  return (
    <div>
      <p className="text-xl sm:text-2xl font-extrabold text-white">{value ? format(value) : '—'}</p>
      <p className="text-[11px] text-white/50 mt-0.5">{label}</p>
    </div>
  );
}

function StepCard({ n, icon, title, text }: { n: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} className="bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-6 relative">
      <span className="absolute top-5 right-5 text-4xl font-extrabold text-neutral2-100">{n}</span>
      <div className="h-12 w-12 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center">{icon}</div>
      <h3 className="mt-4 font-bold text-neutral2-900">{title}</h3>
      <p className="mt-1.5 text-sm text-neutral2-500">{text}</p>
    </motion.div>
  );
}

function CheckItem({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <li className={`flex items-start gap-3 ${dark ? 'text-white/80' : 'text-neutral2-700'}`}>
      <CheckCircle2 className="h-5 w-5 text-teal2-500 mt-0.5 shrink-0" />
      <span>{text}</span>
    </li>
  );
}

function MiniTimeline({ icon, title, sub, tone, status }: { icon: React.ReactNode; title: string; sub: string; tone: string; status?: string }) {
  return (
    <div className="flex items-center gap-3 bg-white rounded-xl border border-neutral2-200/60 p-3">
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-neutral2-900 truncate">{title}</p>
        <p className="text-xs text-neutral2-400">{sub}</p>
      </div>
      {status && <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${status === 'Abnormal' || status === 'Critical' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>{status}</span>}
    </div>
  );
}

function FlowStep({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
      <span className="h-6 w-6 rounded-full bg-teal2-500 text-medical-950 text-xs font-extrabold flex items-center justify-center shrink-0">{n}</span>
      <span className="text-sm text-white/85">{text}</span>
    </div>
  );
}

function SecCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="bg-neutral2-50 rounded-2xl border border-neutral2-200 p-6">
      <div className="h-10 w-10 rounded-xl bg-white border border-neutral2-200 text-medical-700 flex items-center justify-center shadow-soft">{icon}</div>
      <h3 className="mt-4 font-bold text-neutral2-900">{title}</h3>
      <p className="mt-1.5 text-sm text-neutral2-500">{text}</p>
    </div>
  );
}

function Bubble({ from, children }: { from: 'user' | 'ai'; children: React.ReactNode }) {
  return (
    <div className={`flex ${from === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${from === 'user' ? 'bg-medical-500 text-white rounded-br-md' : 'bg-white/10 border border-white/10 text-white rounded-bl-md'}`}>
        {children}
      </div>
    </div>
  );
}

function FooterTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-bold text-white mb-3">{children}</p>;
}
function FooterLinks({ links }: { links: string[] }) {
  return (
    <ul className="space-y-2 text-sm text-white/50">
      {links.map((l) => <li key={l} className="hover:text-teal2-300 cursor-pointer">{l}</li>)}
    </ul>
  );
}

const FAQS = [
  { q: 'Can I have more than one Health ID?', a: 'No. Each citizen has exactly one unique Health ID linked to their verified mobile identity. Duplicate registration is blocked at the source.' },
  { q: 'What happens if my mobile number changes?', a: 'In the real deployment, re-verification via secure identity reference and OTP would be required before re-linking the same Health ID.' },
  { q: 'Is my medical data stored in the QR code?', a: 'Never. The QR code contains only a secure, revocable token that resolves to your identity when verified — no medical records.' },
  { q: 'Who can see my records?', a: 'Only verified professionals you have explicitly granted consent to, for a limited duration, for specific record categories — and every access is logged.' },
  { q: 'How does emergency access work?', a: 'A verified doctor can request a strictly logged, time-boxed 30-minute emergency grant when you cannot approve it yourself.' },
  { q: 'Is ONESTOP HEALTH a medical service?', a: 'No. It is a hackathon prototype for demonstration. It is not a substitute for professional medical advice, diagnosis or treatment.' },
];

const TestTubeIcon = () => <FileText className="h-4 w-4" />;
const SyringeIcon = () => <Activity className="h-4 w-4" />;
const PillIcon = () => <Pill className="h-4 w-4" />;
const HospitalIcon = () => <Building2 className="h-4 w-4" />;
const IdCardIcon = () => <ScanLine className="h-4 w-4" />;
const FileTextIcon = () => <FileText className="h-4 w-4" />;
