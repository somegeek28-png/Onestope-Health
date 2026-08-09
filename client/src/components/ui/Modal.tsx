import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-neutral2-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full bg-white rounded-t-2xl sm:rounded-2xl shadow-lift max-h-[92vh] overflow-y-auto animate-fade-up ${sizes[size]}`}>
        {(title || subtitle) && (
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-white/95 backdrop-blur px-6 py-4 border-b border-neutral2-100 rounded-t-2xl">
            <div>
              {title && <h2 className="text-lg font-bold text-neutral2-900">{title}</h2>}
              {subtitle && <p className="text-sm text-neutral2-500 mt-0.5">{subtitle}</p>}
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral2-100 text-neutral2-500">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
