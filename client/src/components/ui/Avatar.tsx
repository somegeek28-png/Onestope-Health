import { ReactNode } from 'react';

export function Avatar({ name, size = 'md', src }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; src?: string | null }) {
  const initials = name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-24 w-24 text-2xl',
  };
  const palette = ['from-medical-600 to-medical-400', 'from-teal2-600 to-teal2-400', 'from-violet-600 to-violet-400', 'from-amber-500 to-orange-400', 'from-emerald-600 to-teal2-400'];
  const idx = name.charCodeAt(0) % palette.length;
  if (src) {
    return <img src={src} alt={name} className={`${sizes[size]} rounded-full object-cover ring-2 ring-white`} />;
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br ${palette[idx]} flex items-center justify-center font-bold text-white shrink-0`}>
      {initials}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, icon }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        {icon && <div className="h-11 w-11 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center">{icon}</div>}
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-neutral2-900 tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-neutral2-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
