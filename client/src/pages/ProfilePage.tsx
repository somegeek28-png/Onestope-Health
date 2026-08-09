import { useEffect, useState } from 'react';
import { User, Phone, Droplets, Siren, Save, BadgeCheck, FileBadge2, Building2 } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { PageHeader, Avatar } from '../components/ui/Avatar';
import { Card, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../lib/auth';
import { formatDate, maskMobile } from '../lib/utils';

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [emergency, setEmergency] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ email: '', bloodGroup: '', emergencyName: '', emergencyPhone: '', address: '' });
  const toast = useToast();

  const isPatient = user?.role === 'patient';

  useEffect(() => {
    if (!isPatient) return;
    api.get('/patient/emergency-profile').then((r) => {
      const p = r.data.profile;
      setEmergency(p);
      setForm({
        email: p.email || '',
        bloodGroup: p.blood_group || '',
        emergencyName: p.emergency_name || '',
        emergencyPhone: p.emergency_phone || '',
        address: p.address || '',
      });
    }).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPatient]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/patient/profile', form);
      toast.success('Profile updated.');
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your personal and emergency information" icon={<User className="h-5 w-5" />} />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card className="text-center">
            <div className="flex flex-col items-center">
              <Avatar name={user.fullName} size="xl" src={user.photoUrl} />
              <h3 className="mt-4 text-lg font-extrabold text-neutral2-900">{user.fullName}</h3>
              <p className="font-mono text-sm text-medical-700 mt-1">{user.healthId || '—'}</p>
              <div className="mt-2"><Badge tone={user.professionalStatus === 'verified' ? 'green' : 'blue'}>{user.role}{user.professionalStatus ? ` · ${user.professionalStatus}` : ''}</Badge></div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-left">
              <div className="bg-neutral2-50 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase font-bold text-neutral2-400">Date of birth</p>
                <p className="text-sm font-bold text-neutral2-800 mt-0.5">{formatDate(user.dob)}</p>
              </div>
              <div className="bg-neutral2-50 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase font-bold text-neutral2-400">Gender</p>
                <p className="text-sm font-bold text-neutral2-800 mt-0.5 capitalize">{user.gender || '—'}</p>
              </div>
            </div>
          </Card>

          {!isPatient && (
            <Card>
              <CardHeader title="Professional details" />
              <div className="space-y-3 text-sm">
                <InfoRow icon={<FileBadge2 className="h-4 w-4" />} label="License" value={user.licenseNumber || user.pharmacyLicense || '—'} />
                <InfoRow icon={<Building2 className="h-4 w-4" />} label="Organization" value={user.organization || user.pharmacyName || '—'} />
                {user.specialty && <InfoRow icon={<BadgeCheck className="h-4 w-4" />} label="Specialty" value={user.specialty} />}
              </div>
            </Card>
          )}

          {isPatient && emergency && (
            <Card>
              <CardHeader title="Emergency profile" subtitle="Shown to providers during emergency access" />
              <div className="space-y-3">
                {emergency.allergies?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-neutral2-500 uppercase mb-1">Allergies</p>
                    <div className="flex flex-wrap gap-1.5">
                      {emergency.allergies.map((a: any) => (
                        <Badge key={a.allergen} tone="red">{a.allergen} {a.severity ? `(${a.severity})` : ''}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {emergency.activeMedications?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-neutral2-500 uppercase mb-1">Active medications</p>
                    {emergency.activeMedications.map((m: any, i: number) => (
                      <p key={i} className="text-sm text-neutral2-700">{m.name} — {m.dosage} {m.frequency}</p>
                    ))}
                  </div>
                )}
                {emergency.chronicConditions?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-neutral2-500 uppercase mb-1">Chronic conditions</p>
                    {emergency.chronicConditions.map((c: any) => (
                      <p key={c.condition_name} className="text-sm text-neutral2-700">{c.condition_name}{c.icd_code ? ` (${c.icd_code})` : ''}</p>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader title={isPatient ? 'Edit details' : 'Account information'} subtitle="Updates apply instantly across your health records" />
            {isPatient ? (
              <form onSubmit={save} className="space-y-4">
                <div className="bg-neutral2-50 rounded-xl px-4 py-3 flex items-center gap-3">
                  <Phone className="h-4 w-4 text-neutral2-400" />
                  <div>
                    <p className="text-xs text-neutral2-500">Registered mobile (locked, used for OTP verification)</p>
                    <p className="text-sm font-bold text-neutral2-800">{maskMobile(user.mobile)}</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Email" type="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  <Input label="Blood group" placeholder="e.g. O+ (optional)" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} icon={<Droplets className="h-4 w-4" />} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Emergency contact name" placeholder="Family member" value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} />
                  <Input label="Emergency contact phone" placeholder="+91 …" value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} />
                </div>
                <Input label="Address" placeholder="City, State" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <div className="flex justify-end">
                  <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save changes</Button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-neutral2-50 rounded-xl px-4 py-3">
                    <p className="text-xs text-neutral2-500">Email</p>
                    <p className="text-sm font-bold text-neutral2-800">{user.email || '—'}</p>
                  </div>
                  <div className="bg-neutral2-50 rounded-xl px-4 py-3">
                    <p className="text-xs text-neutral2-500">Mobile</p>
                    <p className="text-sm font-bold text-neutral2-800">{maskMobile(user.mobile)}</p>
                  </div>
                </div>
                <p className="text-xs text-neutral2-400">Registration details and credentials are managed by the platform administrator.</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 bg-neutral2-50 rounded-xl px-3.5 py-2.5">
      <span className="text-neutral2-400">{icon}</span>
      <div>
        <p className="text-xs text-neutral2-500">{label}</p>
        <p className="font-semibold text-neutral2-800">{value}</p>
      </div>
    </div>
  );
}
