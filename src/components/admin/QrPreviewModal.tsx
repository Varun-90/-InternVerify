import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import {
  buildVerificationUrl,
  CertificateRecord,
  formatDisplayDate,
  getEffectiveStatus,
} from '../../types/certificate';
import { QrCodeDisplay } from '../QrCodeDisplay';
import { StatusText } from '../StatusText';
import { downloadQrPdf, downloadQrPng } from '../../lib/qrExport';

interface QrPreviewModalProps {
  record: CertificateRecord | null;
  onClose: () => void;
}

export function QrPreviewModal({ record, onClose }: QrPreviewModalProps) {
  const [downloadingType, setDownloadingType] = useState<'png' | 'pdf' | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!record) return null;

  const verificationUrl = buildVerificationUrl(record.referenceNumber);
  const effectiveStatus = getEffectiveStatus(record);

  const handleDownloadPng = async () => {
    setDownloadingType('png');
    try {
      await downloadQrPng(record);
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingType('pdf');
    try {
      await downloadQrPdf(record);
    } finally {
      setDownloadingType(null);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06211A]/60 backdrop-blur-[2px]"
    >
      <div className="bg-white border border-[#DCE5E0] rounded-2xl w-full max-w-lg overflow-hidden print-card">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6EEEA] flex items-center justify-between gap-4 no-print">
          <div>
            <h2 id="qr-modal-title" className="text-base font-bold text-[#0B3B2E]">
              Unique Candidate QR Code
            </h2>
            <p className="text-xs text-[#5E736B] mt-0.5">
              Dedicated verification QR for {record.fullName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR preview"
            className="w-9 h-9 rounded-lg border border-[#DCE5E0] flex items-center justify-center text-[#546860] hover:text-[#0B3B2E] hover:bg-[#F2F7F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable QR Content */}
        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          <p className="text-[11px] font-mono font-semibold text-[#B44304] mb-4">
            DEMO — NOT AN OFFICIAL VERIFICATION SERVICE
          </p>

          <QrCodeDisplay referenceNumber={record.referenceNumber} size={230} />

          <div className="mt-4 space-y-1">
            <p className="text-base font-bold text-[#0B3B2E]">{record.fullName}</p>
            <p className="text-xs text-[#4A5D55]">{record.position}</p>
            <div className="pt-1 flex items-center justify-center gap-3 text-xs text-[#5E736B]">
              <StatusText status={effectiveStatus} />
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Expires {formatDisplayDate(record.expiryDate)}</span>
            </div>
          </div>

          <div className="mt-5 w-full bg-[#F7F9F8] border border-[#DCE5E0] rounded-xl p-3 text-left">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold text-[#546860]">
                Unique Verification URL
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3B2E] hover:text-[#E85D04] transition-colors cursor-pointer no-print"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#156A46]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy URL
                  </>
                )}
              </button>
            </div>
            <p className="font-mono text-xs text-[#0B3B2E] break-all">{verificationUrl}</p>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="px-6 py-4 bg-[#F7F9F8] border-t border-[#E6EEEA] grid grid-cols-2 sm:grid-cols-4 gap-2.5 no-print">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloadingType !== null}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {downloadingType === 'png' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            PNG
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingType !== null}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#E85D04] hover:bg-[#C84B04] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {downloadingType === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            PDF
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0B3B2E] bg-white hover:bg-[#EDF3F0] border border-[#CBD7D1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>

          <Link
            to={`/verify/${encodeURIComponent(record.referenceNumber)}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0B3B2E] bg-white hover:bg-[#EDF3F0] border border-[#CBD7D1] rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open
          </Link>
        </div>
      </div>
    </div>
  );
}
