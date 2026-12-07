import React from 'react';
import { X } from 'lucide-react';
import { ToastMessage } from '../../context/AppDataContext';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const visible = toasts.slice(-2);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 lg:left-[296px] lg:right-auto z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {visible.map((toast) => {
        const toneStyles =
          toast.tone === 'error'
            ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]'
            : toast.tone === 'success'
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#14532D]'
              : 'bg-white border-[#C4CCC5] text-[#1B2420]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 text-sm border rounded animate-modal ${toneStyles}`}
          >
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Скрыть уведомление"
              className="p-0.5 opacity-70 hover:opacity-100 transition-opacity shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
