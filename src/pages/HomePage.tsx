import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { getCertificateByReference, logVerificationActivity } from '../lib/certificates';
import { isValidReferenceFormat, normalizeReferenceNumber } from '../types/certificate';

const HERO_IMAGE_PATH = '/src/assets/images/hero_verification_portal_1797331278634.jpg';

export function HomePage() {
  const navigate = useNavigate();
  const [referenceInput, setReferenceInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [notFoundRef, setNotFoundRef] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setNotFoundRef(null);

    const normalized = normalizeReferenceNumber(referenceInput);
    if (!normalized) {
      setLookupError('Enter an internship reference number such as DEMO-2026-001.');
      return;
    }

    if (!isValidReferenceFormat(normalized)) {
      setLookupError(
        'Reference numbers must be 3–48 uppercase characters using letters, numbers, hyphens, or underscores.'
      );
      return;
    }

    setSearching(true);
    try {
      const record = await getCertificateByReference(normalized);
      if (!record) {
        setNotFoundRef(normalized);
        return;
      }

      void logVerificationActivity(record, 'manual_search');
      navigate(`/verify/${encodeURIComponent(record.referenceNumber)}`, {
        state: {
          preloadedRecord: record,
          loggedManualSearch: true,
        },
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to query the verification database right now.';
      setLookupError(
        msg.includes('Missing or insufficient permissions')
          ? 'Database access check failed. Please retry in a moment.'
          : 'Unable to query the verification database right now. Please try again.'
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#111C18]">
      <DemoNoticeBanner />
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section — 2-Column Asymmetric Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Proposition + Live Database Verification Search */}
            <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-10">
              <div>
                <p className="text-xs font-medium text-[#546860] mb-4">
                  InternVerify <span aria-hidden="true">·</span>{' '}
                  <span className="text-[#E85D04] font-semibold">Where Data Meets Intelligence</span>
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0B3B2E] leading-[1.12] [text-wrap:balance]">
                  Verify internship demonstration records with unique QR intelligence.
                </h1>

                <p className="mt-5 text-base text-[#4A5D55] leading-relaxed max-w-2xl">
                  Enter a candidate&apos;s internship reference number or scan their unique
                  certificate QR code to query the live demonstration database and inspect the
                  read-only credential dossier.
                </p>

                {/* Manual Reference Number Search Box */}
                <form onSubmit={handleVerifySubmit} className="mt-8" noValidate>
                  <label
                    htmlFor="reference-lookup"
                    className="block text-sm font-semibold text-[#0B3B2E] mb-2"
                  >
                    Reference Number Lookup
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#5F736B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="reference-lookup"
                        type="text"
                        value={referenceInput}
                        onChange={(e) => {
                          setReferenceInput(e.target.value.toUpperCase());
                          if (lookupError) setLookupError(null);
                          if (notFoundRef) setNotFoundRef(null);
                        }}
                        placeholder="Enter reference number (e.g. DEMO-2026-001)"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={48}
                        className="w-full h-12 pl-10 pr-4 bg-[#F7F9F8] border border-[#CBD7D1] rounded-xl font-mono text-sm text-[#0B3B2E] placeholder:text-[#7B8E86] placeholder:font-sans focus:bg-white focus:outline-none focus:border-[#0B3B2E] focus:ring-2 focus:ring-[#0B3B2E]/15 transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searching}
                      className="h-12 px-6 inline-flex items-center justify-center gap-2 bg-[#E85D04] hover:bg-[#C84B04] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B3B2E]"
                    >
                      {searching ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Checking Database
                        </>
                      ) : (
                        <>
                          Verify Record
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2.5 text-xs text-[#5E736B]">
                    Queries the live database directly. Unregistered or deleted reference numbers
                    return a record-not-found response.
                  </p>
                </form>

                {/* Validation Error Feedback */}
                {lookupError && (
                  <div
                    role="alert"
                    className="mt-5 p-4 bg-[#FFF7F0] border border-[#F2C6A6] rounded-xl flex items-start gap-3"
                  >
                    <AlertCircle className="w-4 h-4 text-[#C84B04] shrink-0 mt-0.5" />
                    <p className="text-sm text-[#8F3503]">{lookupError}</p>
                  </div>
                )}

                {/* Record Not Found Feedback */}
                {notFoundRef && (
                  <div
                    role="alert"
                    className="mt-5 p-4 bg-[#FEF2F2] border border-[#F5C2C2] rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-[#991B1B] font-semibold text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Record Not Found</span>
                    </div>
                    <p className="text-sm text-[#7F1D1D] leading-relaxed">
                      No demonstration certificate matches reference number{' '}
                      <span className="font-mono font-semibold">{notFoundRef}</span>. It may be
                      unregistered, mistyped, or removed by an administrator.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-[#E6EEEA] flex flex-wrap items-center justify-between gap-4 text-xs text-[#546860]">
                <span>Read-only public lookup · Verified admin writes only</span>
                <Link
                  to="/admin"
                  className="font-semibold text-[#0B3B2E] hover:text-[#E85D04] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                >
                  Manage records in Admin Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Column: Bespoke Architectural Hero Asset */}
            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#DCE5E0] bg-[#0B3B2E] min-h-[340px] lg:min-h-full flex flex-col justify-end">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Modern corporate headquarters atrium representing verified institutional intelligence"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#06211A] via-[#0B3B2E] to-[#186A53] flex items-center justify-center">
                  <Building2 className="w-16 h-16 text-white/20" />
                </div>
              )}

              {/* Measured Contrast Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#06211A]/95 via-[#06211A]/45 to-transparent"
              />

              <div className="relative z-10 p-6 sm:p-8 text-white space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono text-[#F4A261]">
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span>Unique Verification Route</span>
                </div>
                <p className="font-mono text-lg sm:text-xl font-semibold tracking-tight text-white">
                  /verify/DEMO-2026-001
                </p>
                <p className="text-sm text-[#D6E6DF] leading-relaxed">
                  Each registered candidate receives a distinct QR code linked directly to their
                  dedicated verification page, downloadable in high-resolution PNG and print-ready
                  PDF formats.
                </p>
              </div>
            </div>
          </div>

          {/* 4-Column Structural Specification Row Below Hero Split */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE5E0] rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-[#E6EEEA]">
            <div className="p-6">
              <p className="text-xs font-medium text-[#5E736B]">Verification Path</p>
              <p className="mt-1.5 text-lg font-bold text-[#0B3B2E] font-mono tabular-nums">
                1:1 Unique URL
              </p>
              <p className="mt-1 text-xs text-[#546860]">
                Dedicated route and QR code per candidate
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-[#5E736B]">Default Demo Expiry</p>
              <p className="mt-1.5 text-lg font-bold text-[#0B3B2E] tabular-nums">
                31 December 2032
              </p>
              <p className="mt-1 text-xs text-[#546860]">
                Automatic status switch once expired
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-[#5E736B]">Export Formats</p>
              <p className="mt-1.5 text-lg font-bold text-[#0B3B2E]">PNG &amp; Print PDF</p>
              <p className="mt-1 text-xs text-[#546860]">
                Reference number embedded below every QR
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-[#5E736B]">Access Integrity</p>
              <p className="mt-1.5 text-lg font-bold text-[#0B3B2E]">Read-Only Public</p>
              <p className="mt-1 text-xs text-[#546860]">
                Admin writes gated by verified sign-in
              </p>
            </div>
          </div>
        </section>

        {/* How QR Verification Works — Editorial Numbered Architecture */}
        <section
          id="how-it-works"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#DCE5E0]"
        >
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B3B2E] [text-wrap:balance]">
              How QR-based credential verification works
            </h2>
            <p className="mt-3 text-base text-[#4A5D55] leading-relaxed">
              Every lookup checks the live database directly so revoked, expired, or removed
              demonstration records immediately reflect their real state.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#DCE5E0] border border-[#DCE5E0] rounded-2xl overflow-hidden">
            <article className="bg-white p-7 sm:p-8">
              <p className="font-mono text-xs font-semibold text-[#E85D04] tabular-nums mb-2">
                01. Candidate Registration
              </p>
              <h3 className="text-lg font-bold text-[#0B3B2E]">
                Unique database ID and reference key
              </h3>
              <p className="mt-2.5 text-sm text-[#4A5D55] leading-relaxed">
                Authenticated administrators register each intern with a globally unique database
                record ID and unique reference number such as{' '}
                <span className="font-mono text-[#0B3B2E]">DEMO-2026-001</span>. Duplicate reference
                numbers are rejected automatically.
              </p>
            </article>

            <article className="bg-white p-7 sm:p-8">
              <p className="font-mono text-xs font-semibold text-[#E85D04] tabular-nums mb-2">
                02. Distinct QR Generation
              </p>
              <h3 className="text-lg font-bold text-[#0B3B2E]">
                Dedicated QR encoded per candidate
              </h3>
              <p className="mt-2.5 text-sm text-[#4A5D55] leading-relaxed">
                A high-error-correction QR matrix is generated specifically for that
                candidate&apos;s verification URL with their reference number printed directly
                underneath. QR codes are never shared or reused across candidates.
              </p>
            </article>

            <article className="bg-white p-7 sm:p-8">
              <p className="font-mono text-xs font-semibold text-[#E85D04] tabular-nums mb-2">
                03. Real-Time Lookup &amp; Audit
              </p>
              <h3 className="text-lg font-bold text-[#0B3B2E]">
                Exact-match read-only verification page
              </h3>
              <p className="mt-2.5 text-sm text-[#4A5D55] leading-relaxed">
                Scanning a QR code or submitting a reference number fetches the exact record from
                Firestore, validates its expiry date dynamically, renders the read-only dossier, and
                records an immutable verification activity entry.
              </p>
            </article>

            <article className="bg-white p-7 sm:p-8">
              <p className="font-mono text-xs font-semibold text-[#E85D04] tabular-nums mb-2">
                04. Lifecycle Enforcement
              </p>
              <h3 className="text-lg font-bold text-[#0B3B2E]">
                Immediate deletion and expiry invalidation
              </h3>
              <p className="mt-2.5 text-sm text-[#4A5D55] leading-relaxed">
                Deleting a record from the Admin Dashboard immediately causes its QR link and manual
                lookup to return Record Not Found. Records past their expiry date automatically
                present an Expired status.
              </p>
            </article>
          </div>
        </section>

        {/* Documentation & Admin Access Callout */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
          <div className="bg-[#0B3B2E] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[#F4A261]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Administrator Workspace &amp; Technical Documentation</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight [text-wrap:balance]">
                Issue demonstration records, download print-ready QR sheets, or inspect the schema.
              </h2>
              <p className="text-sm text-[#C7DDD4] leading-relaxed">
                Sign in with an authorized administrator account to register candidates, export
                high-resolution PNG and PDF QR codes, and monitor verification activity logs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#E85D04] hover:bg-[#C84B04] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Open Admin Dashboard
              </Link>
              <Link
                to="/docs"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Read Schema &amp; Setup Docs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
