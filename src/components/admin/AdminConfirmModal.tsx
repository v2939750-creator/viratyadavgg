import { AlertTriangle, X } from 'lucide-react';

interface AdminConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AdminConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: AdminConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101010]/70 backdrop-blur-[2px] flex items-center justify-center p-4 zevrn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div className="bg-[#FFFFFF] border border-[#101010]/20 max-w-md w-full p-6 space-y-5 shadow-2xl zevrn-modal-panel">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-red-700" />
            </div>
            <div>
              <h3 id="admin-confirm-title" className="font-display text-2xl text-[#101010]">
                {title}
              </h3>
              <p className="text-xs text-[#292929]/80 mt-1 leading-relaxed">{description}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close modal"
            className="text-[#292929]/60 hover:text-[#101010] cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#101010]/10">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 border border-[#101010]/20 text-xs uppercase tracking-wider hover:bg-[#F5F1E8] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="px-5 py-2 bg-red-700 hover:bg-red-800 text-[#FFFFFF] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
