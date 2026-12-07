import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_CLASSES: Record<ToastMessage['variant'], string> = {
  success: 'border-[#C6E3D0] bg-[#FFFFFF] text-[#1D6B44]',
  info: 'border-[#D4E0CD] bg-[#FFFFFF] text-[#173F35]',
  warning: 'border-[#F0D7A7] bg-[#FFFFFF] text-[#9A5B13]',
  error: 'border-[#EFC8C8] bg-[#FFFFFF] text-[#A63A3A]',
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 left-4 right-4 z-[60] flex flex-col items-center gap-2 sm:left-auto sm:right-6 sm:items-end"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-3.5 shadow-lg ${VARIANT_CLASSES[toast.variant]}`}
        >
          <span className="mt-0.5 shrink-0" aria-hidden="true">
            {toast.variant === 'success' ? (
              <CheckCircle2 size={18} />
            ) : toast.variant === 'error' ? (
              <AlertCircle size={18} />
            ) : (
              <Info size={18} />
            )}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#202923]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#5E6761]">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded-lg p-1 text-[#777F79] hover:bg-[#F2F4EF] hover:text-[#202923] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
