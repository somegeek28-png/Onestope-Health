import { motion } from 'framer-motion';
import { Stethoscope, Pill, FileText, Syringe, Activity, TestTube, Hospital, AlertTriangle, HeartPulse, Package, Circle } from 'lucide-react';
import { TimelineEntry } from '../lib/types';
import { formatDate } from '../lib/utils';
import { Badge } from './ui/Badge';

const icons: Record<string, { icon: React.ElementType; color: string }> = {
  consultation: { icon: Stethoscope, color: 'bg-medical-50 text-medical-600' },
  medication: { icon: Pill, color: 'bg-violet-50 text-violet-600' },
  prescription: { icon: FileText, color: 'bg-blue-50 text-blue-600' },
  vaccination: { icon: Syringe, color: 'bg-emerald-50 text-emerald-600' },
  surgery: { icon: Activity, color: 'bg-amber-50 text-amber-600' },
  lab_report: { icon: TestTube, color: 'bg-cyan-50 text-cyan-600' },
  hospitalization: { icon: Hospital, color: 'bg-rose-50 text-rose-600' },
  allergy: { icon: AlertTriangle, color: 'bg-orange-50 text-orange-600' },
  chronic_condition: { icon: HeartPulse, color: 'bg-pink-50 text-pink-600' },
  dispensing: { icon: Package, color: 'bg-teal-50 text-teal-600' },
};

export function typeLabel(type: string): string {
  return (type || '').replace(/_/g, ' ');
}

export function MedicalTimeline({ entries, compact = false }: { entries: TimelineEntry[]; compact?: boolean }) {
  return (
    <div className="relative">
      <div className="absolute left-[22px] top-2 bottom-2 w-px bg-gradient-to-b from-medical-200 via-neutral2-200 to-teal2-200" />
      <div className="space-y-1">
        {entries.map((e, i) => {
          const meta = icons[e.type] ?? { icon: Circle, color: 'bg-neutral2-100 text-neutral2-500' };
          const Icon = meta.icon;
          return (
            <motion.div
              key={e.id + i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.6), duration: 0.3 }}
              className="relative pl-14 pr-2 py-2.5"
            >
              <div className={`absolute left-2 top-2.5 h-10 w-10 rounded-xl flex items-center justify-center ${meta.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="bg-white rounded-xl border border-neutral2-200/70 px-4 py-3 shadow-soft hover:shadow-lift transition-shadow">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-neutral2-900">{e.title}</p>
                  <div className="flex items-center gap-2">
                    {e.status && e.type !== 'allergy' && <Badge>{e.status}</Badge>}
                    {e.severity && <Badge tone={e.severity === 'severe' ? 'red' : e.severity === 'moderate' ? 'amber' : 'gray'}>{e.severity}</Badge>}
                  </div>
                </div>
                <p className="text-xs text-neutral2-500 mt-0.5">
                  <span className="font-semibold uppercase tracking-wide text-neutral2-400 text-[10px]">{typeLabel(e.type)}</span>
                  {e.date && <span className="mx-1.5">·</span>}
                  {e.date && formatDate(e.date)}
                  {e.provider && <span className="mx-1.5">·</span>}
                  {e.provider && <span className="text-neutral2-500">{e.provider}</span>}
                </p>
                {e.detail && !compact && <p className="text-sm text-neutral2-600 mt-1.5 line-clamp-2">{e.detail}</p>}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
