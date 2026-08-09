import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode, forwardRef } from 'react';

interface BaseProps {
  label?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & BaseProps>(function Input(
  { label, error, hint, icon, className = '', ...rest },
  ref
) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-semibold text-neutral2-700 mb-1.5">{label}</label>}
      <div className="relative">
        {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral2-400">{icon}</span>}
        <input
          ref={ref}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral2-900 placeholder:text-neutral2-400 outline-none transition focus:ring-2 ${icon ? 'pl-10' : ''} ${
            error ? 'border-red-300 focus:ring-red-200 focus:border-red-400' : 'border-neutral2-300 focus:ring-medical-100 focus:border-medical-500'
          } ${className}`}
          {...rest}
        />
      </div>
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-neutral2-500">{hint}</p> : null}
    </div>
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & BaseProps>(function Select(
  { label, error, hint, className = '', children, ...rest },
  ref
) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-semibold text-neutral2-700 mb-1.5">{label}</label>}
      <select
        ref={ref}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral2-900 outline-none transition focus:ring-2 ${
          error ? 'border-red-300 focus:ring-red-200' : 'border-neutral2-300 focus:ring-medical-100 focus:border-medical-500'
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-neutral2-500">{hint}</p> : null}
    </div>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & BaseProps>(function TextArea(
  { label, error, hint, className = '', ...rest },
  ref
) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-semibold text-neutral2-700 mb-1.5">{label}</label>}
      <textarea
        ref={ref}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral2-900 placeholder:text-neutral2-400 outline-none transition focus:ring-2 ${
          error ? 'border-red-300 focus:ring-red-200' : 'border-neutral2-300 focus:ring-medical-100 focus:border-medical-500'
        } ${className}`}
        {...rest}
      />
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-neutral2-500">{hint}</p> : null}
    </div>
  );
});
