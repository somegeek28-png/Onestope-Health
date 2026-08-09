import { ReactNode } from 'react';

type Tone = 'green' | 'blue' | 'amber' | 'red' | 'gray' | 'teal' | 'violet';

const tones: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  blue: 'bg-medical-50 text-medical-700 border-medical-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  gray: 'bg-neutral2-100 text-neutral2-600 border-neutral2-200',
  teal: 'bg-teal2-50 text-teal2-700 border-teal2-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
};

export function statusTone(status?: string): Tone {
  const s = (status || '').toLowerCase();
  if (['verified', 'active', 'approved', 'completed', 'dispensed', 'confirmed', 'normal', 'paid', 'success'].some((x) => s.includes(x))) return 'green';
  if (['pending', 'scheduled', 'partial'].some((x) => s.includes(x))) return 'amber';
  if (['rejected', 'suspended', 'denied', 'revoked', 'cancelled', 'critical', 'expired', 'inactive'].some((x) => s.includes(x))) return 'red';
  if (['abnormal'].some((x) => s.includes(x))) return 'amber';
  if (['admitted'].some((x) => s.includes(x))) return 'blue';
  return 'gray';
}

export function Badge({ children, tone, className = '' }: { children: ReactNode; tone?: Tone; className?: string }) {
  const t = tone ?? statusTone(typeof children === 'string' ? children : undefined);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[t]} ${className}`}>
      {children}
    </span>
  );
}
