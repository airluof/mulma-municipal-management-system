import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  open: boolean;
  title: string;
  kicker?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  title,
  kicker,
  onClose,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111915]/40 animate-fade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="w-full max-w-lg bg-white border-l border-[#DCE1DC] h-full flex flex-col animate-drawer"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#DCE1DC]">
          <div className="min-w-0">
            {kicker && (
              <p className="text-xs font-mono text-[#64716B] mb-1 tabular-nums">{kicker}</p>
            )}
            <h2 id="drawer-title" className="text-lg font-semibold text-[#1B2420] leading-snug">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть панель просмотра"
            className="p-1.5 -mr-1.5 text-[#64716B] hover:text-[#1B2420] hover:bg-[#F0F2EF] rounded transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto flex-1 space-y-6">{children}</div>

        {footer && (
          <div className="px-6 py-4 bg-[#F8F9F7] border-t border-[#DCE1DC] flex items-center justify-between gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
