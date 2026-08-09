import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Stethoscope, MapPin, Building2, Mail, HeartPulse, Phone } from 'lucide-react';
import api from '../../lib/api';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Spinner';

export default function FindDoctors() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ specialty: '', city: '', hospital: '' });

  useEffect(() => {
    fetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  async function fetch() {
    setLoading(true);
    try {
      const res = await api.get('/public/doctors', { params: filters });
      setDoctors(res.data.doctors);
      setSpecialties(res.data.specialties);
      setCities(res.data.cities);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral2-50">
      <header className="bg-medical-950 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal2-400 to-medical-400 flex items-center justify-center"><HeartPulse className="h-5 w-5" /></div>
              <div><p className="font-extrabold leading-none tracking-tight">ONESTOP</p><p className="text-[10px] font-bold tracking-[0.2em] text-teal2-300">HEALTH</p></div>
            </Link>
            <Link to="/" className="text-sm text-white/70 hover:text-white">← Back home</Link>
          </div>
          <div className="mt-8">
            <h1 className="text-3xl font-extrabold tracking-tight">Find a doctor or specialist</h1>
            <p className="mt-2 text-white/70">Verified professionals across partner hospitals and clinics. (Demo directory)</p>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Card className="mb-6 p-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <FilterSelect label="Specialty" value={filters.specialty} onChange={(v) => setFilters((f) => ({ ...f, specialty: v }))} options={specialties} />
            <FilterSelect label="City" value={filters.city} onChange={(v) => setFilters((f) => ({ ...f, city: v }))} options={cities} />
            <div>
              <label className="block text-sm font-semibold text-neutral2-700 mb-1.5">Hospital</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral2-400" />
                <input
                  value={filters.hospital}
                  onChange={(e) => setFilters((f) => ({ ...f, hospital: e.target.value }))}
                  placeholder="Search hospital…"
                  className="w-full rounded-xl border border-neutral2-300 bg-white px-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
                />
              </div>
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48 w-full rounded-2xl" />)}
          </div>
        ) : doctors.length === 0 ? (
          <Card className="text-center py-14">
            <p className="text-lg font-bold text-neutral2-700">No doctors match your filters</p>
            <p className="text-sm text-neutral2-500 mt-1">Try clearing a filter or choose a different specialty.</p>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {doctors.map((d, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card hover className="h-full">
                  <div className="flex items-start justify-between">
                    <Avatar name={d.name} size="lg" />
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5"><Stethoscope className="h-3 w-3" /> Verified</span>
                  </div>
                  <h3 className="mt-3 font-extrabold text-neutral2-900">{d.name}</h3>
                  <p className="text-sm font-semibold text-medical-700">{d.specialty}</p>
                  <div className="mt-3 space-y-1.5 text-sm text-neutral2-500">
                    <p className="flex items-center gap-2"><Building2 className="h-4 w-4 text-neutral2-400" /> {d.organization || 'Independent'}</p>
                    <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-neutral2-400" /> {d.address || 'Location not shared'}</p>
                    <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-neutral2-400" /> {d.email || '—'}</p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-neutral2-700 mb-1.5">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-neutral2-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500">
        <option value="">All</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
