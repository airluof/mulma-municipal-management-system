import React from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  warningNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  warningNote,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      open={open}
      title={title}
      onClose={busy ? () => {} : onCancel}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] rounded hover:bg-[#F0F2EF] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 text-sm font-medium text-white rounded transition-colors disabled:opacity-50 whitespace-nowrap ${
              tone === 'danger'
                ? 'bg-[#991B1B] hover:bg-[#7F1D1D]'
                : 'bg-[#1B5E3F] hover:bg-[#144930]'
            }`}
          >
            {busy ? 'Выполнение…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-[#37433E] leading-relaxed">{description}</p>
      {warningNote && (
        <p className="mt-3 p-3 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] rounded leading-relaxed">
          {warningNote}
        </p>
      )}
    </Modal>
  );
};
