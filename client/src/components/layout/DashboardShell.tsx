import { useState, ReactNode, useEffect } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, HeartPulse, Stethoscope, Pill, FileText, Calendar, ShieldCheck,
  Bell, LogOut, Menu, X, ScanLine, Activity, HelpCircle, User, Home, ClipboardCheck, Users, Building2, Database, History,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const navByRole: Record<string, NavItem[]> = {
  patient: [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/health-card', label: 'Health Card', icon: HeartPulse },
    { to: '/app/medical-records', label: 'Medical Records', icon: ClipboardCheck },
    { to: '/app/medications', label: 'Medications', icon: Pill },
    { to: '/app/appointments', label: 'Appointments', icon: Calendar },
    { to: '/app/privacy', label: 'Privacy & Access', icon: ShieldCheck },
    { to: '/app/ai', label: 'ONESTOP AI', icon: Activity },
  ],
  doctor: [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/patients', label: 'My Patients', icon: Stethoscope },
    { to: '/app/verify-patient', label: 'Verify Health ID', icon: ScanLine },
    { to: '/app/schedule', label: 'Appointments', icon: Calendar },
    { to: '/app/access', label: 'Access Requests', icon: ShieldCheck },
    { to: '/app/ai', label: 'ONESTOP AI', icon: Activity },
  ],
  pharmacist: [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/verify-patient', label: 'Verify Patient', icon: ScanLine },
    { to: '/app/dispense', label: 'Dispense Medicine', icon: Pill },
    { to: '/app/access', label: 'Access Requests', icon: ShieldCheck },
  ],
  admin: [
    { to: '/app/dashboard', label: 'Analytics', icon: LayoutDashboard },
    { to: '/app/verify-professionals', label: 'Verify Professionals', icon: ClipboardCheck },
    { to: '/app/manage-patients', label: 'Patients', icon: Users },
    { to: '/app/manage-hospitals', label: 'Hospitals', icon: Building2 },
    { to: '/app/audit', label: 'Audit Logs', icon: History },
    { to: '/app/manage-consents', label: 'Consents', icon: ShieldCheck },
  ],
};

export function DashboardShell({ active }: { children?: ReactNode; active?: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const nav = navByRole[user?.role ?? 'patient'] ?? [];

  useEffect(() => {
    fetch('/api/notifications')
      .then((r) => r.json())
      .then((d) => setUnread(d.unread ?? 0))
      .catch(() => {});
  }, [user?.role]);

  const brand = (
    <div className="flex items-center gap-2.5 px-5 h-16">
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-medical-600 to-teal2-500 flex items-center justify-center text-white">
        <HeartPulse className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm font-extrabold text-white leading-none tracking-tight">ONESTOP</p>
        <p className="text-[10px] text-white/60 font-semibold tracking-wide">HEALTH</p>
      </div>
    </div>
  );

  const sidebar = (
    <div className="flex flex-col h-full bg-medical-950">
      {brand}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isActive ? 'bg-medical-700/70 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 space-y-1">
        <NavLink to="/app/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-white/65 hover:bg-white/5 hover:text-white">
          <User className="h-4.5 w-4.5" /> Profile
        </NavLink>
        <NavLink to="/" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-white/65 hover:bg-white/5 hover:text-white">
          <Home className="h-4.5 w-4.5" /> Home
        </NavLink>
        <button onClick={logout} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-300 hover:bg-red-500/10">
          <LogOut className="h-4.5 w-4.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral2-50">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{sidebar}</aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral2-900/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72">
            {sidebar}
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 -right-12 p-2 text-white"><X className="h-6 w-6" /></button>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur border-b border-neutral2-200/70">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-neutral2-100">
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-sm font-bold text-neutral2-900 capitalize">
                  {active ?? (user?.role === 'patient' ? 'My Health' : user?.role === 'doctor' ? 'Doctor' : user?.role === 'pharmacist' ? 'Pharmacy' : 'Admin')}
                </p>
                <p className="text-xs text-neutral2-500 hidden sm:block">{user?.healthId ?? 'ONESTOP HEALTH'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {user?.professionalStatus && (
                <Badge tone={user.professionalStatus === 'verified' ? 'green' : 'amber'} className="hidden sm:inline-flex">
                  {user.professionalStatus}
                </Badge>
              )}
              <button onClick={() => navigate('/app/notifications')} className="relative p-2 rounded-xl hover:bg-neutral2-100 text-neutral2-600">
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold">{unread}</span>}
              </button>
              <div className="flex items-center gap-2.5">
                <Avatar name={user?.fullName ?? '?'} size="sm" />
                <div className="hidden md:block">
                  <p className="text-sm font-semibold text-neutral2-800 leading-none">{user?.fullName}</p>
                  <p className="text-xs text-neutral2-400 mt-0.5 capitalize">{user?.role}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto"><Outlet /></main>

        <footer className="px-6 pb-6 text-center">
          <p className="text-xs text-neutral2-400">
            ONESTOP HEALTH is a hackathon prototype, not a substitute for professional medical advice.
          </p>
        </footer>
      </div>
    </div>
  );
}
