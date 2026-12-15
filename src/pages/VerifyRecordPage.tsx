import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { StatusText } from '../components/StatusText';
import { QrCodeDisplay } from '../components/QrCodeDisplay';
import { getCertificateByReference, logVerificationActivity } from '../lib/certificates';
import {
  buildVerificationUrl,
  CertificateRecord,
  formatDisplayDate,
  formatTimestamp,
  getEffectiveStatus,
  isValidReferenceFormat,
  normalizeReferenceNumber,
} from '../types/certificate';

const BRAND_SEAL_PATH = '/src/assets/images/brand_emblem_seal_1797331278493.jpg';

interface RouteLocationState {
  preloadedRecord?: CertificateRecord;
  loggedManualSearch?: boolean;
}

export function VerifyRecordPage() {
  const { referenceNumber: rawParam = '' } = useParams<{ referenceNumber: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = (location.state as RouteLocationState | null) ?? null;

  const normalizedRef = normalizeReferenceNumber(decodeURIComponent(rawParam));

  const [record, setRecord] = useState<CertificateRecord | null>(
    routeState?.preloadedRecord &&
      routeState.preloadedRecord.referenceNumber === normalizedRef
      ? routeState.preloadedRecord
      : null
  );
  const [loading, setLoading] = useState<boolean>(
    !(
      routeState?.preloadedRecord &&
      routeState.preloadedRecord.referenceNumber === normalizedRef
    )
  );
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'ref' | 'url' | null>(null);
  const [quickSearch, setQuickSearch] = useState('');
  const [sealImgFailed, setSealImgFailed] = useState(false);

  const loggedRefKey = useRef<string | null>(
    routeState?.loggedManualSearch ? normalizedRef : null
  );

  useEffect(() => {
    let active = true;

    async function loadRecord() {
      if (!normalizedRef || !isValidReferenceFormat(normalizedRef)) {
        setRecord(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setFetchError(null);
      try {
        const fetched = await getCertificateByReference(normalizedRef);
        if (!active) return;

        setRecord(fetched);
        if (fetched && loggedRefKey.current !== fetched.referenceNumber) {
          loggedRefKey.current = fetched.referenceNumber;
          void logVerificationActivity(fetched, 'qr_scan');
        }
      } catch {
        if (!active) return;
        setFetchError('Unable to retrieve this demonstration record from the database.');
      } finally {
        if (active) setLoading(false);
      }
    }

    // Always re-verify against Firestore to ensure deleted or updated records never appear stale
    void loadRecord();

    return () => {
      active = false;
    };
  }, [normalizedRef]);

  const handleCopy = async (text: string, type: 'ref' | 'url') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(type);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const nextRef = normalizeReferenceNumber(quickSearch);
    if (!nextRef) return;
    setQuickSearch('');
    navigate(`/verify/${encodeURIComponent(nextRef)}`);
  };

  const verificationUrl = buildVerificationUrl(record?.referenceNumber ?? normalizedRef);
  const effectiveStatus = record ? getEffectiveStatus(record) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#111C18]">
      <DemoNoticeBanner />
      <PublicHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-6 flex items-center justify-between gap-4 no-print">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5D55] hover:text-[#0B3B2E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Verification Search
          </Link>
          <span className="text-xs font-mono text-[#5E736B]">Read-Only Public Record</span>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="bg-white border border-[#DCE5E0] rounded-2xl p-8 space-y-6 animate-pulse">
            <div className="h-12 bg-[#ECF2EF] rounded-xl w-full" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-4">
                <div className="h-8 bg-[#ECF2EF] rounded w-2/3" />
                <div className="h-5 bg-[#ECF2EF] rounded w-1/2" />
                <div className="space-y-3 pt-4">
                  <div className="h-10 bg-[#F3F7F5] rounded" />
                  <div className="h-10 bg-[#F3F7F5] rounded" />
                  <div className="h-10 bg-[#F3F7F5] rounded" />
                  <div className="h-10 bg-[#F3F7F5] rounded" />
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col items-center justify-center">
                <div className="w-56 h-56 bg-[#ECF2EF] rounded-xl" />
                <div className="mt-4 h-5 bg-[#ECF2EF] rounded w-36" />
              </div>
            </div>
          </div>
        )}

        {/* Database Fetch Error */}
        {!loading && fetchError && (
          <div className="bg-white border border-[#F5C2C2] rounded-2xl p-8 text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-[#B91C1C] mx-auto" />
            <h1 className="text-xl font-bold text-[#0B3B2E]">Verification Lookup Error</h1>
            <p className="text-sm text-[#4A5D55] max-w-md mx-auto">{fetchError}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0B3B2E] text-white rounded-lg hover:bg-[#11513F] transition-colors"
            >
              Return to Search
            </Link>
          </div>
        )}

        {/* Record Not Found / Deleted */}
        {!loading && !fetchError && !record && (
          <div className="bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden">
            <div className="bg-[#FFF7F0] border-b border-[#F2C6A6] px-6 py-3.5 flex items-center gap-2.5 text-[#9A3803]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="text-xs font-mono font-semibold tracking-wide">
                DEMONSTRATION RECORD — NOT OFFICIALLY VERIFIED
              </span>
            </div>

            <div className="p-8 sm:p-10 text-center max-w-xl mx-auto space-y-5">
              <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] border border-[#F5C2C2] flex items-center justify-center mx-auto text-[#B91C1C]">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-[#0B3B2E]">
                  Demonstration Record Not Found
                </h1>
                <p className="text-sm text-[#4A5D55] leading-relaxed">
                  Reference number{' '}
                  <span className="font-mono font-semibold text-[#0B3B2E]">
                    {normalizedRef || '(empty)'}
                  </span>{' '}
                  does not match any active demonstration record in the database. It may be invalid
                  or permanently deleted by an administrator.
                </p>
              </div>

              <form onSubmit={handleQuickLookup} className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value.toUpperCase())}
                    placeholder="Try another reference (e.g. DEMO-2026-001)"
                    className="w-full h-11 pl-10 pr-4 bg-[#F7F9F8] border border-[#CBD7D1] rounded-xl font-mono text-sm text-[#0B3B2E] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 px-5 bg-[#E85D04] hover:bg-[#C84B04] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Reference
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Valid / Expired / Revoked Demonstration Record Card */}
        {!loading && !fetchError && record && effectiveStatus && (
          <article className="bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden print-card">
            {/* Prominent Required Demonstration Banner */}
            <div className="bg-[#FFF4EB] border-b border-[#F2C6A6] px-6 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#9A3803]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-mono font-bold tracking-wide">
                  DEMONSTRATION RECORD — NOT OFFICIALLY VERIFIED
                </span>
              </div>
              <span className="text-xs font-mono text-[#8F3503] tabular-nums">
                Ref: {record.referenceNumber}
              </span>
            </div>

            {/* Company Logo & Credential Header */}
            <div className="px-6 sm:px-8 py-6 bg-[#0B3B2E] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                  {!sealImgFailed ? (
                    <img
                      src={BRAND_SEAL_PATH}
                      alt="InternVerify emblem"
                      referrerPolicy="no-referrer"
                      onError={() => setSealImgFailed(true)}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ShieldCheck className="w-8 h-8 text-[#0B3B2E]" />
                  )}
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    InternVerify
                  </h1>
                  <p className="text-sm text-[#B7D4C8]">Where Data Meets Intelligence</p>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs text-[#9BB6AC]">Demonstration Record Expiry</p>
                <p className="text-sm font-mono font-semibold text-white tabular-nums mt-0.5">
                  {formatDisplayDate(record.expiryDate)}
                </p>
              </div>
            </div>

            {/* Main 2-Column Verification Dossier */}
            <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
              {/* Candidate Details Column */}
              <div className="lg:col-span-8 space-y-6">
                <div className="pb-6 border-b border-[#E6EEEA] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#5E736B] mb-1">Candidate Name</p>
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B3B2E]">
                      {record.fullName}
                    </h2>
                    <p className="mt-1 text-base font-medium text-[#3D524A]">{record.position}</p>
                  </div>

                  <div className="pt-1">
                    <StatusText status={effectiveStatus} verbose />
                  </div>
                </div>

                {/* Expired or Revoked Explanation Notice */}
                {effectiveStatus === 'expired' && (
                  <div
                    role="status"
                    className="p-4 bg-[#FFF7F0] border border-[#F2C6A6] rounded-xl text-sm text-[#8F3503]"
                  >
                    This demonstration record has passed its expiry date (
                    <span className="font-semibold">{formatDisplayDate(record.expiryDate)}</span>)
                    and is displayed with an <strong>Expired</strong> status.
                  </div>
                )}

                {effectiveStatus === 'revoked' && (
                  <div
                    role="status"
                    className="p-4 bg-[#FEF2F2] border border-[#F5C2C2] rounded-xl text-sm text-[#991B1B]"
                  >
                    This demonstration record has been marked as <strong>Revoked</strong> by an
                    administrator and is no longer active.
                  </div>
                )}

                {/* Complete Structured Metadata List */}
                <dl className="divide-y divide-[#E8EFEC] border-t border-b border-[#E8EFEC]">
                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Candidate Full Name
                    </dt>
                    <dd className="sm:col-span-2 text-sm font-semibold text-[#111C18]">
                      {record.fullName}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Candidate Email Address
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#111C18] break-all">
                      {record.email}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Internship Position
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#111C18]">{record.position}</dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                    <dt className="text-xs font-semibold text-[#546860]">
                      Internship Reference Number
                    </dt>
                    <dd className="sm:col-span-2 flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold text-[#0B3B2E] tabular-nums">
                        {record.referenceNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(record.referenceNumber, 'ref')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#546860] hover:text-[#0B3B2E] transition-colors cursor-pointer no-print"
                      >
                        {copiedField === 'ref' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#156A46]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Internship Start Date
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#111C18] tabular-nums">
                      {formatDisplayDate(record.startDate)}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Internship Completion Date
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#111C18] tabular-nums">
                      {record.endDate
                        ? formatDisplayDate(record.endDate)
                        : 'Ongoing / Not applicable'}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Record Creation Date
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#111C18] tabular-nums">
                      {formatTimestamp(record.createdAt)}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Demonstration Record Expiry Date
                    </dt>
                    <dd className="sm:col-span-2 text-sm font-medium text-[#111C18] tabular-nums">
                      {formatDisplayDate(record.expiryDate)}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                    <dt className="text-xs font-semibold text-[#546860]">Current Record Status</dt>
                    <dd className="sm:col-span-2">
                      <StatusText status={effectiveStatus} />
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-xs font-semibold text-[#546860] sm:pt-0.5">
                      Unique Database Record ID
                    </dt>
                    <dd className="sm:col-span-2 font-mono text-xs text-[#546860] break-all tabular-nums">
                      {record.recordId}
                    </dd>
                  </div>
                </dl>

                {/* Prominent Demonstration Disclaimer */}
                <div className="bg-[#F7F9F8] border border-[#DCE5E0] rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-bold text-[#0B3B2E]">
                    Educational Demonstration Disclaimer
                  </p>
                  <p className="text-xs text-[#4A5D55] leading-relaxed">
                    This page displays a read-only record generated by{' '}
                    <strong>InternVerify</strong> solely to demonstrate QR-based
                    document verification workflows. It is not an official employment credential,
                    academic transcript, or third-party background verification service.
                  </p>
                </div>
              </div>

              {/* QR Verification Identity Column */}
              <div className="lg:col-span-4 flex flex-col justify-between bg-[#F7F9F8] border border-[#DCE5E0] rounded-xl p-6">
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-xs font-semibold text-[#0B3B2E]">QR Verification Identity</p>
                    <p className="text-xs text-[#5E736B] mt-0.5">
                      Scan to verify this exact demonstration URL
                    </p>
                  </div>

                  <QrCodeDisplay referenceNumber={record.referenceNumber} size={200} />

                  <div className="pt-3 border-t border-[#DCE5E0] space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#546860]">Verification URL</p>
                    <p className="font-mono text-[11px] text-[#0B3B2E] break-all leading-relaxed bg-white border border-[#DCE5E0] rounded-lg p-2.5">
                      {verificationUrl}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5 no-print">
                  <button
                    type="button"
                    onClick={() => handleCopy(verificationUrl, 'url')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B3B2E] bg-white hover:bg-[#EDF3F0] border border-[#CBD7D1] rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedField === 'url' ? (
                      <>
                        <Check className="w-4 h-4 text-[#156A46]" />
                        Verification URL Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Verification URL
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] rounded-lg transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Print High-Resolution Record
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
