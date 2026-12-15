import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';
import {
  CertificateFormInput,
  CertificateRecord,
  CertificateStatus,
  DEFAULT_EXPIRY_DATE,
  generateNextReferenceNumber,
  getTodayIsoDate,
  validateCertificateInput,
} from '../../types/certificate';

interface CandidateFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialRecord?: CertificateRecord | null;
  existingReferenceNumbers: string[];
  onClose: () => void;
  onSubmit: (data: CertificateFormInput) => Promise<void>;
}

const STATUS_OPTIONS: { value: CertificateStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

export function CandidateFormModal({
  isOpen,
  mode,
  initialRecord,
  existingReferenceNumbers,
  onClose,
  onSubmit,
}: CandidateFormModalProps) {
  const [form, setForm] = useState<CertificateFormInput>({
    referenceNumber: '',
    fullName: '',
    email: '',
    position: '',
    startDate: getTodayIsoDate(),
    endDate: '',
    expiryDate: DEFAULT_EXPIRY_DATE,
    status: 'active',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (mode === 'edit' && initialRecord) {
      setForm({
        referenceNumber: initialRecord.referenceNumber,
        fullName: initialRecord.fullName,
        email: initialRecord.email,
        position: initialRecord.position,
        startDate: initialRecord.startDate,
        endDate: initialRecord.endDate,
        expiryDate: initialRecord.expiryDate || DEFAULT_EXPIRY_DATE,
        status: initialRecord.status,
      });
    } else {
      setForm({
        referenceNumber: generateNextReferenceNumber(existingReferenceNumbers),
        fullName: '',
        email: '',
        position: '',
        startDate: getTodayIsoDate(),
        endDate: '',
        expiryDate: DEFAULT_EXPIRY_DATE,
        status: 'active',
      });
    }
  }, [isOpen, mode, initialRecord, existingReferenceNumbers]);

  if (!isOpen) return null;

  const handleFieldChange = <K extends keyof CertificateFormInput>(
    field: K,
    value: CertificateFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateCertificateInput(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        referenceNumber: form.referenceNumber.trim().toUpperCase(),
      });
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to save candidate record. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06211A]/60 backdrop-blur-[2px]"
    >
      <div className="bg-white border border-[#DCE5E0] rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#E6EEEA] flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div>
            <h2 id="candidate-modal-title" className="text-lg font-bold text-[#0B3B2E]">
              {mode === 'create' ? 'Add New Candidate Record' : 'Edit Candidate Record'}
            </h2>
            <p className="text-xs text-[#5E736B] mt-0.5">
              {mode === 'create'
                ? 'Generates a unique database record, verification URL, and dedicated QR code.'
                : 'Updates immediately reflect on the candidate’s live public verification page.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg border border-[#DCE5E0] flex items-center justify-center text-[#546860] hover:text-[#0B3B2E] hover:bg-[#F2F7F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          {error && (
            <div
              role="alert"
              className="p-3.5 bg-[#FEF2F2] border border-[#F5C2C2] rounded-xl flex items-start gap-2.5 text-sm text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Reference Number */}
          <div>
            <label
              htmlFor="cand-ref"
              className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
            >
              Internship Reference Number *
            </label>
            <div className="flex gap-2">
              <input
                id="cand-ref"
                type="text"
                value={form.referenceNumber}
                disabled={mode === 'edit'}
                onChange={(e) =>
                  handleFieldChange('referenceNumber', e.target.value.toUpperCase())
                }
                placeholder="DEMO-2026-001"
                maxLength={48}
                required
                className="flex-1 h-10 px-3.5 bg-[#F7F9F8] disabled:bg-[#EDF2EF] disabled:text-[#5E736B] border border-[#CBD7D1] rounded-lg font-mono text-sm text-[#0B3B2E] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
              {mode === 'create' && (
                <button
                  type="button"
                  onClick={() =>
                    handleFieldChange(
                      'referenceNumber',
                      generateNextReferenceNumber(existingReferenceNumbers)
                    )
                  }
                  className="h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B2E] bg-white hover:bg-[#F2F7F5] border border-[#CBD7D1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Auto-Generate
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-[#5E736B]">
              {mode === 'create'
                ? 'Must be unique. Powers the dedicated /verify/<reference> URL and QR code.'
                : 'Reference numbers are immutable after creation to preserve QR link integrity.'}
            </p>
          </div>

          {/* Full Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cand-name"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="cand-name"
                type="text"
                value={form.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                placeholder="e.g. Aarav Mehta"
                maxLength={120}
                required
                className="w-full h-10 px-3.5 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>

            <div>
              <label
                htmlFor="cand-email"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Email Address *
              </label>
              <input
                id="cand-email"
                type="email"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="candidate@example.com"
                maxLength={160}
                required
                className="w-full h-10 px-3.5 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          {/* Internship Position & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="cand-position"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Internship Position *
              </label>
              <input
                id="cand-position"
                type="text"
                value={form.position}
                onChange={(e) => handleFieldChange('position', e.target.value)}
                placeholder="e.g. Data Intelligence & Analytics Intern"
                maxLength={140}
                required
                className="w-full h-10 px-3.5 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>

            <div>
              <label
                htmlFor="cand-status"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Record Status *
              </label>
              <select
                id="cand-status"
                value={form.status}
                onChange={(e) =>
                  handleFieldChange('status', e.target.value as CertificateStatus)
                }
                className="w-full h-10 px-3 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dates Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="cand-start"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Internship Start Date *
              </label>
              <input
                id="cand-start"
                type="date"
                value={form.startDate}
                onChange={(e) => handleFieldChange('startDate', e.target.value)}
                required
                className="w-full h-10 px-3 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm font-mono tabular-nums text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>

            <div>
              <label
                htmlFor="cand-end"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Completion Date (Optional)
              </label>
              <input
                id="cand-end"
                type="date"
                value={form.endDate}
                onChange={(e) => handleFieldChange('endDate', e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm font-mono tabular-nums text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>

            <div>
              <label
                htmlFor="cand-expiry"
                className="block text-xs font-semibold text-[#0B3B2E] mb-1.5"
              >
                Record Expiry Date *
              </label>
              <input
                id="cand-expiry"
                type="date"
                value={form.expiryDate}
                onChange={(e) => handleFieldChange('expiryDate', e.target.value)}
                required
                className="w-full h-10 px-3 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm font-mono tabular-nums text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          <p className="text-xs text-[#5E736B]">
            Default demonstration record expiry is{' '}
            <span className="font-mono font-semibold text-[#0B3B2E]">31 December 2032</span>{' '}
            (2032-12-31). Records past their expiry date automatically display as Expired.
          </p>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-[#E6EEEA] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-[#4A5D55] hover:text-[#0B3B2E] bg-white border border-[#CBD7D1] hover:bg-[#F2F7F5] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#E85D04] hover:bg-[#C84B04] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'create' ? 'Create Candidate Record' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
