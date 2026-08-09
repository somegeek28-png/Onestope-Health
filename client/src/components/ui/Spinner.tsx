import { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <div className="flex items-center justify-center py-10">
      <div className={`animate-spin rounded-full border-[3px] border-medical-200 border-t-medical-600 ${className}`} />
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`rounded-lg bg-gradient-to-r from-neutral2-100 via-neutral2-50 to-neutral2-100 animate-shimmer bg-[length:700px_100%] ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-10 w-2/3" />
    </div>
  );
}

export function EmptyState({ title, description, icon, action }: { title: string; description?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="h-14 w-14 rounded-2xl bg-medical-50 text-medical-500 flex items-center justify-center mb-4">
        {icon ?? <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="text-base font-bold text-neutral2-900">{title}</h3>
      {description && <p className="text-sm text-neutral2-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  icon,
  tone = 'blue',
  sub,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: 'blue' | 'teal' | 'amber' | 'red' | 'violet' | 'green';
  sub?: string;
}) {
  const tones = {
    blue: 'bg-medical-50 text-medical-600',
    teal: 'bg-teal2-50 text-teal2-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
    green: 'bg-emerald-50 text-emerald-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-neutral2-200/70 shadow-soft p-5 flex items-center gap-4">
      <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${tones[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold text-neutral2-900 leading-tight">{value}</p>
        <p className="text-sm text-neutral2-500 truncate">{label}</p>
        {sub && <p className="text-xs text-neutral2-400">{sub}</p>}
      </div>
    </div>
  );
}
