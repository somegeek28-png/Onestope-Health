import { ReactNode } from 'react';

interface TabItem {
  value: string;
  label: ReactNode;
  count?: number;
}

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: TabItem[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 bg-neutral2-100 p-1 rounded-xl w-fit max-w-full overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
            value === t.value ? 'bg-white text-medical-700 shadow-sm' : 'text-neutral2-500 hover:text-neutral2-700'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`text-xs rounded-full px-1.5 py-0.5 ${value === t.value ? 'bg-medical-100 text-medical-700' : 'bg-neutral2-200 text-neutral2-600'}`}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
