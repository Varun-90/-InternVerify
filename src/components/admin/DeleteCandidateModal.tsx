import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { CertificateRecord } from '../../types/certificate';

interface DeleteCandidateModalProps {
  record: CertificateRecord | null;
  onClose: () => void;
  onConfirm: (referenceNumber: string) => Promise<void>;
}

export function DeleteCandidateModal({
  record,
  onClose,
  onConfirm,
}: DeleteCandidateModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!record) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm(record.referenceNumber);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06211A]/60 backdrop-blur-[2px]"
    >
      <div className="bg-white border border-[#DCE5E0] rounded-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] border border-[#F5C2C2] flex items-center justify-center text-[#B91C1C] shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 id="delete-modal-title" className="text-base font-bold text-[#0B3B2E]">
              Delete Candidate Record?
            </h2>
            <p className="text-sm text-[#4A5D55] leading-relaxed">
              Permanently remove{' '}
              <strong className="text-[#111C18]">{record.fullName}</strong> (
              <span className="font-mono text-xs font-semibold text-[#0B3B2E]">
                {record.referenceNumber}
              </span>
              )? Its QR code and public verification URL will immediately return Record Not Found.
            </p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#F5C2C2] rounded-lg p-3">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2 text-sm font-medium text-[#4A5D55] bg-white border border-[#CBD7D1] hover:bg-[#F2F7F5] rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="px-4 py-2 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </div>
  );
}
