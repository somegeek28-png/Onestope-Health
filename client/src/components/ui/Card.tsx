import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

export function Card({ children, className = '', padding = 'md', hover }: CardProps) {
  const pad = padding === 'none' ? '' : padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-8' : 'p-6';
  return (
    <div
      className={`bg-white rounded-2xl border border-neutral2-200/70 shadow-soft ${pad} ${hover ? 'transition-all duration-200 hover:shadow-lift hover:-translate-y-0.5' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4">
      <div>
        <h3 className="text-base font-bold text-neutral2-900">{title}</h3>
        {subtitle && <p className="text-sm text-neutral2-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
