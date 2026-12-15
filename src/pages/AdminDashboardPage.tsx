import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { StatusText } from '../components/StatusText';
import { QrCodeDisplay } from '../components/QrCodeDisplay';
import { CandidateFormModal } from '../components/admin/CandidateFormModal';
import { QrPreviewModal } from '../components/admin/QrPreviewModal';
import { DeleteCandidateModal } from '../components/admin/DeleteCandidateModal';
import {
  createCertificate,
  deleteCertificate,
  listCertificates,
  listVerificationLogs,
  seedSampleDemoRecords,
  updateCertificate,
} from '../lib/certificates';
import { downloadQrPdf, downloadQrPng } from '../lib/qrExport';
import {
  buildVerificationUrl,
  CertificateFormInput,
  CertificateRecord,
  CertificateStatus,
  formatDisplayDate,
  formatTimestamp,
  getEffectiveStatus,
  VerificationLog,
} from '../types/certificate';

type AdminTab = 'overview' | 'candidates' | 'qrcodes' | 'activity';
type StatusFilter = 'all' | CertificateStatus;

const BRAND_SEAL_PATH = '/src/assets/images/brand_emblem_seal_1797331278493.jpg';

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Overview',
  candidates: 'Candidate Directory',
  qrcodes: 'QR Code Center',
  activity: 'Verification Activity',
};

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signOut,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingRecord, setEditingRecord] = useState<CertificateRecord | null>(null);

  const [qrModalRecord, setQrModalRecord] = useState<CertificateRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CertificateRecord | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [busyQrRef, setBusyQrRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [sealFailed, setSealFailed] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [certList, logList] = await Promise.all([
        listCertificates(200),
        listVerificationLogs(100),
      ]);
      setCertificates(certList);
      setLogs(logList);
    } catch (err: unknown) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'Failed to load records from Firestore. Please refresh.'
      );
    } finally {
      setDataLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && !adminCheckLoading && user && isAdmin) {
      void loadDashboardData();
    }
  }, [authReady, adminCheckLoading, user, isAdmin, loadDashboardData]);

  const stats = useMemo(() => {
    let activeOrCompleted = 0;
    let expiredOrRevoked = 0;

    for (const c of certificates) {
      const eff = getEffectiveStatus(c);
      if (eff === 'active' || eff === 'completed') {
        activeOrCompleted += 1;
      } else {
        expiredOrRevoked += 1;
      }
    }

    return {
      total: certificates.length,
      activeOrCompleted,
      expiredOrRevoked,
      verifications: logs.length,
    };
  }, [certificates, logs]);

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      const eff = getEffectiveStatus(c);
      if (statusFilter !== 'all' && eff !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.referenceNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.position.toLowerCase().includes(q)
      );
    });
  }, [certificates, searchQuery, statusFilter]);

  const existingRefs = useMemo(
    () => certificates.map((c) => c.referenceNumber),
    [certificates]
  );

  const openCreateModal = () => {
    setFormMode('create');
    setEditingRecord(null);
    setFormModalOpen(true);
  };

  const openEditModal = (record: CertificateRecord) => {
    setFormMode('edit');
    setEditingRecord(record);
    setFormModalOpen(true);
  };

  const handleSaveCandidate = async (data: CertificateFormInput) => {
    if (!user) return;
    if (formMode === 'create') {
      const created = await createCertificate(data, user.uid);
      setCertificates((prev) => [created, ...prev]);
      showToast(`Created demonstration record ${created.referenceNumber}`);
    } else if (editingRecord) {
      await updateCertificate(editingRecord.referenceNumber, {
        fullName: data.fullName,
        email: data.email,
        position: data.position,
        startDate: data.startDate,
        endDate: data.endDate,
        expiryDate: data.expiryDate,
        status: data.status,
      });
      await loadDashboardData();
      showToast(`Updated record ${editingRecord.referenceNumber}`);
    }
  };

  const handleDeleteCandidate = async (referenceNumber: string) => {
    await deleteCertificate(referenceNumber);
    setCertificates((prev) => prev.filter((c) => c.referenceNumber !== referenceNumber));
    showToast(`Deleted ${referenceNumber}. Its QR link now returns Record Not Found.`);
  };

  const handleSeedSamples = async () => {
    if (!user) return;
    setSeeding(true);
    setDataError(null);
    try {
      const added = await seedSampleDemoRecords(user.uid);
      await loadDashboardData();
      showToast(
        added > 0
          ? `Added ${added} sample demonstration records.`
          : 'All sample demonstration records already exist.'
      );
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to seed sample demonstration records.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickDownload = async (
    record: CertificateRecord,
    format: 'png' | 'pdf'
  ) => {
    const key = `${record.referenceNumber}-${format}`;
    setBusyQrRef(key);
    try {
      if (format === 'png') {
        await downloadQrPng(record);
      } else {
        await downloadQrPdf(record);
      }
    } finally {
      setBusyQrRef(null);
    }
  };

  const handleCopyLink = async (referenceNumber: string) => {
    try {
      await navigator.clipboard.writeText(buildVerificationUrl(referenceNumber));
      setCopiedRef(referenceNumber);
      window.setTimeout(() => setCopiedRef(null), 2000);
    } catch {
      // ignore
    }
  };

  // Gate 1: Auth Initialization Loader
  if (!authReady || (user && adminCheckLoading)) {
    return (
      <div className="min-h-screen bg-[#F7F9F8] flex flex-col">
        <DemoNoticeBanner />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="flex items-center gap-3 text-sm text-[#4A5D55]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0B3B2E]" />
            <span>Verifying administrator session…</span>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Unauthenticated Admin Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F9F8] flex flex-col">
        <DemoNoticeBanner />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE5E0] rounded-2xl p-8 space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl border border-[#DCE5E0] p-1.5 bg-white shrink-0 flex items-center justify-center">
                {!sealFailed ? (
                  <img
                    src={BRAND_SEAL_PATH}
                    alt="InternVerify emblem"
                    referrerPolicy="no-referrer"
                    onError={() => setSealFailed(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <ShieldCheck className="w-7 h-7 text-[#0B3B2E]" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#0B3B2E]">Administrator Sign In</h1>
                <p className="text-xs text-[#546860]">
                  InternVerify · Where Data Meets Intelligence
                </p>
              </div>
            </div>

            <p className="text-sm text-[#4A5D55] leading-relaxed">
              Sign in with an authorized administrator Google account to manage candidate records,
              generate unique verification QR codes, and review verification activity.
            </p>

            {authError && (
              <div
                role="alert"
                className="p-3.5 bg-[#FEF2F2] border border-[#F5C2C2] rounded-xl flex items-start gap-2.5 text-xs text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 px-4 text-sm font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] rounded-xl transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#F47A29]" />
              Sign in with Google
            </button>

            <div className="pt-4 border-t border-[#E6EEEA] flex items-center justify-between text-xs text-[#5E736B]">
              <Link to="/" className="hover:text-[#0B3B2E] font-medium transition-colors">
                ← Public Verification Portal
              </Link>
              <Link to="/docs" className="hover:text-[#0B3B2E] transition-colors">
                Security Docs
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Gate 3: Authenticated but Unauthorized Account
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F9F8] flex flex-col">
        <DemoNoticeBanner />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE5E0] rounded-2xl p-8 space-y-5 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] border border-[#F5C2C2] flex items-center justify-center text-[#B91C1C] mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-[#0B3B2E]">Administrator Access Required</h1>
              <p className="text-sm text-[#4A5D55] leading-relaxed">
                Signed in as{' '}
                <span className="font-mono font-semibold text-[#0B3B2E]">{user.email}</span>, which
                does not have administrator privileges for this portal.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={signOut}
                className="flex-1 h-10 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
              <Link
                to="/"
                className="flex-1 h-10 inline-flex items-center justify-center text-sm font-semibold text-[#0B3B2E] bg-white border border-[#CBD7D1] hover:bg-[#F2F7F5] rounded-lg transition-colors"
              >
                Public Portal
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Authorized Admin Workspace
  const sidebarNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'candidates', label: 'Candidates', icon: Users },
    { id: 'qrcodes', label: 'QR Code Center', icon: QrCode },
    { id: 'activity', label: 'Verification Activity', icon: Activity },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#111C18]">
      <DemoNoticeBanner />

      <div className="flex-1 flex min-h-0">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-[#06211A]/50 lg:hidden"
          />
        )}

        {/* Sidebar Navigation (256px desktop) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B3B2E] text-white flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 no-print ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-5 space-y-7">
            <div className="flex items-center justify-between gap-2">
              <Link to="/" className="space-y-0.5 block">
                <span className="block text-sm font-bold tracking-tight text-white">
                  InternVerify
                </span>
                <span className="block text-[11px] text-[#9BB6AC]">Admin Control Center</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="lg:hidden p-1.5 text-[#B7D4C8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="Admin dashboard navigation" className="space-y-1">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white/14 text-white font-semibold'
                        : 'text-[#C2DBD1] hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#F47A29]' : 'text-[#8FB0A3]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-5 border-t border-white/10 space-y-1">
              <p className="px-3.5 text-[11px] font-medium text-[#8FB0A3] mb-1.5">External Views</p>
              <Link
                to="/"
                className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm text-[#C2DBD1] hover:bg-white/8 hover:text-white transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-[#8FB0A3]" />
                <span>Public Portal</span>
              </Link>
              <Link
                to="/docs"
                className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm text-[#C2DBD1] hover:bg-white/8 hover:text-white transition-colors"
              >
                <FileCode2 className="w-4 h-4 text-[#8FB0A3]" />
                <span>Schema &amp; Docs</span>
              </Link>
            </div>
          </div>

          {/* Admin Account Footer */}
          <div className="p-4 border-t border-white/10 space-y-3">
            <div className="px-2">
              <p className="text-[11px] text-[#8FB0A3]">Signed in administrator</p>
              <p className="text-xs font-mono text-white truncate" title={user.email ?? ''}>
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/16 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Context Header (Breadcrumb + Single Primary Action) */}
          <header className="h-16 bg-white border-b border-[#DCE5E0] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="lg:hidden w-9 h-9 rounded-lg border border-[#DCE5E0] flex items-center justify-center text-[#0B3B2E] hover:bg-[#F2F7F5]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm truncate">
                <span className="text-[#5E736B] hidden sm:inline">Admin Console</span>
                <span className="text-[#9AB0A6] hidden sm:inline">/</span>
                <span className="font-semibold text-[#0B3B2E] truncate">
                  {TAB_TITLES[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void loadDashboardData()}
                disabled={dataLoading}
                aria-label="Refresh records"
                className="w-9 h-9 inline-flex items-center justify-center text-[#4A5D55] hover:text-[#0B3B2E] bg-white border border-[#DCE5E0] hover:bg-[#F2F7F5] rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#E85D04] hover:bg-[#C84B04] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Candidate
              </button>
            </div>
          </header>

          {/* Content Area */}
          <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Inline Feedback Toast */}
            {toastMessage && (
              <div
                role="status"
                className="p-3.5 bg-[#EDF7F2] border border-[#B7DFCC] rounded-xl flex items-center justify-between gap-4 text-sm text-[#0B3B2E]"
              >
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#156A46] shrink-0" />
                  <span>{toastMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="text-xs font-medium text-[#4A5D55] hover:text-[#0B3B2E] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Database Error Banner */}
            {dataError && (
              <div
                role="alert"
                className="p-4 bg-[#FEF2F2] border border-[#F5C2C2] rounded-xl flex items-start gap-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{dataError}</span>
              </div>
            )}

            {/* =============================================================== */}
            {/* TAB 1: OVERVIEW                                                 */}
            {/* =============================================================== */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* 4-Column Flat KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE5E0] rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-[#E6EEEA]">
                  <div className="p-6">
                    <p className="text-xs font-medium text-[#5E736B]">Total Candidates</p>
                    <p className="mt-2 text-3xl font-bold text-[#0B3B2E] font-mono tabular-nums">
                      {stats.total}
                    </p>
                    <p className="mt-1 text-xs text-[#546860]">Registered unique records</p>
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-medium text-[#5E736B]">Active &amp; Completed</p>
                    <p className="mt-2 text-3xl font-bold text-[#156A46] font-mono tabular-nums">
                      {stats.activeOrCompleted}
                    </p>
                    <p className="mt-1 text-xs text-[#546860]">Currently valid demo records</p>
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-medium text-[#5E736B]">Expired &amp; Revoked</p>
                    <p className="mt-2 text-3xl font-bold text-[#B44304] font-mono tabular-nums">
                      {stats.expiredOrRevoked}
                    </p>
                    <p className="mt-1 text-xs text-[#546860]">Inactive or past expiry date</p>
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-medium text-[#5E736B]">Verification Activity</p>
                    <p className="mt-2 text-3xl font-bold text-[#0B3B2E] font-mono tabular-nums">
                      {stats.verifications}
                    </p>
                    <p className="mt-1 text-xs text-[#546860]">Logged QR &amp; manual lookups</p>
                  </div>
                </div>

                {/* Empty Onboarding Prompt when 0 records */}
                {!dataLoading && certificates.length === 0 ? (
                  <div className="bg-white border border-[#DCE5E0] rounded-2xl p-10 text-center space-y-4">
                    <Database className="w-10 h-10 text-[#0B3B2E]/40 mx-auto" />
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h2 className="text-lg font-bold text-[#0B3B2E]">
                        No candidate records registered yet
                      </h2>
                      <p className="text-sm text-[#4A5D55]">
                        Add your first candidate manually or seed 4 realistic sample demonstration
                        records (Active, Completed, Expired, and Revoked) to test QR verification
                        immediately.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#E85D04] hover:bg-[#C84B04] rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add First Candidate
                      </button>
                      <button
                        type="button"
                        onClick={handleSeedSamples}
                        disabled={seeding}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B3B2E] bg-white hover:bg-[#F2F7F5] border border-[#CBD7D1] rounded-lg transition-colors cursor-pointer"
                      >
                        {seeding ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Database className="w-4 h-4" />
                        )}
                        Seed 4 Demo Records
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Recent Candidates */}
                    <div className="lg:col-span-7 bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#E6EEEA] flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#0B3B2E]">Recent Candidates</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('candidates')}
                          className="text-xs font-semibold text-[#E85D04] hover:text-[#C84B04] cursor-pointer"
                        >
                          View All →
                        </button>
                      </div>
                      <div className="divide-y divide-[#EDF2EF]">
                        {certificates.slice(0, 5).map((cert) => (
                          <div
                            key={cert.referenceNumber}
                            className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F9FBFA] transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#111C18] truncate">
                                {cert.fullName}
                              </p>
                              <p className="text-xs text-[#546860] truncate">
                                <span className="font-mono text-[#0B3B2E] font-medium">
                                  {cert.referenceNumber}
                                </span>{' '}
                                <span aria-hidden="true">·</span> {cert.position}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <StatusText status={getEffectiveStatus(cert)} />
                              <button
                                type="button"
                                onClick={() => setQrModalRecord(cert)}
                                aria-label={`Inspect QR code for ${cert.fullName}`}
                                className="p-2 text-[#4A5D55] hover:text-[#0B3B2E] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
                              >
                                <QrCode className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recent Verification Activity */}
                    <div className="lg:col-span-5 bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#E6EEEA] flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#0B3B2E]">Recent Lookups</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('activity')}
                          className="text-xs font-semibold text-[#E85D04] hover:text-[#C84B04] cursor-pointer"
                        >
                          Full Log →
                        </button>
                      </div>
                      {logs.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#5E736B]">
                          No public verification lookups recorded yet. Scan a candidate QR code or
                          test a reference lookup on the home page.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#EDF2EF]">
                          {logs.slice(0, 6).map((log) => (
                            <div
                              key={log.id}
                              className="px-6 py-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-mono font-semibold text-[#0B3B2E] truncate">
                                  {log.referenceNumber}
                                </p>
                                <p className="text-xs text-[#546860] truncate">
                                  {log.candidateName} ·{' '}
                                  {log.source === 'qr_scan' ? 'QR Scan' : 'Manual Search'}
                                </p>
                              </div>
                              <span className="text-[11px] font-mono text-[#5E736B] tabular-nums shrink-0">
                                {formatTimestamp(log.verifiedAt)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* =============================================================== */}
            {/* TAB 2: CANDIDATES TABLE                                         */}
            {/* =============================================================== */}
            {activeTab === 'candidates' && (
              <div className="space-y-4">
                {/* Search + Segmented Status Filter Bar */}
                <div className="bg-white border border-[#DCE5E0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#5E736B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, reference number, email, or position…"
                      className="w-full h-10 pl-10 pr-4 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-sm text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 p-1 bg-[#F2F7F5] border border-[#DCE5E0] rounded-lg overflow-x-auto">
                      {(['all', 'active', 'completed', 'expired', 'revoked'] as StatusFilter[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              statusFilter === st
                                ? 'bg-white text-[#0B3B2E] font-semibold shadow-xs'
                                : 'text-[#546860] hover:text-[#0B3B2E]'
                            }`}
                          >
                            {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleSeedSamples}
                      disabled={seeding}
                      className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B2E] bg-white hover:bg-[#F2F7F5] border border-[#CBD7D1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {seeding ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Database className="w-3.5 h-3.5" />
                      )}
                      Seed Samples
                    </button>
                  </div>
                </div>

                {/* High-Density Candidate Data Grid */}
                <div className="bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden">
                  {dataLoading ? (
                    <div className="p-8 space-y-3 animate-pulse">
                      <div className="h-10 bg-[#F2F7F5] rounded" />
                      <div className="h-10 bg-[#F2F7F5] rounded" />
                      <div className="h-10 bg-[#F2F7F5] rounded" />
                    </div>
                  ) : filteredCertificates.length === 0 ? (
                    <div className="p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-[#0B3B2E]">
                        No matching candidate records found
                      </p>
                      <p className="text-xs text-[#5E736B]">
                        {certificates.length === 0
                          ? 'Register a new candidate or click Seed Samples to populate demonstration data.'
                          : 'Try adjusting your search terms or status filter.'}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#DCE5E0] bg-[#F7F9F8] text-xs font-semibold text-[#546860]">
                            <th className="py-3 px-5">Reference</th>
                            <th className="py-3 px-4">Candidate</th>
                            <th className="py-3 px-4">Internship Position</th>
                            <th className="py-3 px-4">Dates / Expiry</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDF2EF] text-sm">
                          {filteredCertificates.map((cert) => {
                            const effStatus = getEffectiveStatus(cert);
                            return (
                              <tr
                                key={cert.referenceNumber}
                                className="hover:bg-[#F9FBFA] transition-colors"
                              >
                                <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B3B2E] whitespace-nowrap tabular-nums">
                                  {cert.referenceNumber}
                                </td>
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-[#111C18] whitespace-nowrap">
                                    {cert.fullName}
                                  </p>
                                  <p className="text-xs text-[#5E736B] truncate max-w-[220px]">
                                    {cert.email}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 text-sm text-[#2A3D36] max-w-[240px] truncate">
                                  {cert.position}
                                </td>
                                <td className="py-3.5 px-4 text-xs text-[#4A5D55] whitespace-nowrap tabular-nums">
                                  <p>
                                    {cert.startDate} → {cert.endDate || 'Ongoing'}
                                  </p>
                                  <p className="text-[11px] text-[#6B7E76]">
                                    Expires {cert.expiryDate}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <StatusText status={effStatus} />
                                </td>
                                <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setQrModalRecord(cert)}
                                      title="View & Download QR Code"
                                      className="px-2.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
                                    >
                                      <QrCode className="w-3.5 h-3.5" />
                                      QR
                                    </button>
                                    <Link
                                      to={`/verify/${encodeURIComponent(cert.referenceNumber)}`}
                                      title="Open Public Verification Page"
                                      className="p-2 text-[#4A5D55] hover:text-[#0B3B2E] hover:bg-[#EDF3F0] rounded-lg transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(cert)}
                                      title="Edit Candidate"
                                      className="p-2 text-[#4A5D55] hover:text-[#0B3B2E] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(cert)}
                                      title="Delete Candidate"
                                      className="p-2 text-[#5E736B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* TAB 3: QR CODE CENTER                                           */}
            {/* =============================================================== */}
            {activeTab === 'qrcodes' && (
              <div className="space-y-5">
                <div className="bg-white border border-[#DCE5E0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0B3B2E]">
                      Individual Candidate QR Codes
                    </h2>
                    <p className="text-xs text-[#546860] mt-0.5">
                      Every QR code uniquely encodes its candidate&apos;s dedicated verification URL
                      with the reference number embedded underneath.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#5E736B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter QR cards…"
                      className="w-full h-9 pl-9 pr-3 bg-[#F7F9F8] border border-[#CBD7D1] rounded-lg text-xs text-[#111C18] focus:bg-white focus:outline-none focus:border-[#0B3B2E]"
                    />
                  </div>
                </div>

                {filteredCertificates.length === 0 ? (
                  <div className="bg-white border border-[#DCE5E0] rounded-2xl p-10 text-center text-sm text-[#546860]">
                    No candidate QR codes to display. Add a candidate to generate a unique QR code.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredCertificates.map((cert) => {
                      const pngBusy = busyQrRef === `${cert.referenceNumber}-png`;
                      const pdfBusy = busyQrRef === `${cert.referenceNumber}-pdf`;
                      return (
                        <div
                          key={cert.referenceNumber}
                          className="bg-white border border-[#DCE5E0] rounded-2xl p-6 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#EDF2EF]">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-[#0B3B2E] truncate">
                                  {cert.fullName}
                                </h3>
                                <p className="text-xs text-[#546860] truncate">{cert.position}</p>
                              </div>
                              <StatusText status={getEffectiveStatus(cert)} />
                            </div>

                            <div className="py-5 flex justify-center">
                              <QrCodeDisplay referenceNumber={cert.referenceNumber} size={172} />
                            </div>

                            <p className="text-[11px] text-[#5E736B] text-center tabular-nums mb-4">
                              Expires {formatDisplayDate(cert.expiryDate)}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#EDF2EF]">
                            <button
                              type="button"
                              onClick={() => void handleQuickDownload(cert, 'png')}
                              disabled={pngBusy}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                            >
                              {pngBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              Download PNG
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleQuickDownload(cert, 'pdf')}
                              disabled={pdfBusy}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#E85D04] hover:bg-[#C84B04] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                            >
                              {pdfBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <FileText className="w-3.5 h-3.5" />
                              )}
                              Download PDF
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleCopyLink(cert.referenceNumber)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B3B2E] bg-[#F7F9F8] hover:bg-[#EDF3F0] border border-[#DCE5E0] rounded-lg transition-colors cursor-pointer"
                            >
                              {copiedRef === cert.referenceNumber ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#156A46]" />
                                  Copied URL
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy URL
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setQrModalRecord(cert)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B3B2E] bg-[#F7F9F8] hover:bg-[#EDF3F0] border border-[#DCE5E0] rounded-lg transition-colors cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Print View
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* =============================================================== */}
            {/* TAB 4: VERIFICATION ACTIVITY                                    */}
            {/* =============================================================== */}
            {activeTab === 'activity' && (
              <div className="bg-white border border-[#DCE5E0] rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E6EEEA] flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0B3B2E]">Verification Activity Log</h2>
                    <p className="text-xs text-[#546860] mt-0.5">
                      Immutable chronological log of public QR scans and manual reference lookups.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#5E736B] tabular-nums">
                    {logs.length} recorded events
                  </span>
                </div>

                {logs.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#546860]">
                    No verification lookups have been logged yet. Open any candidate&apos;s public
                    verification page or search a reference number to generate live activity.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#DCE5E0] bg-[#F7F9F8] text-xs font-semibold text-[#546860]">
                          <th className="py-3 px-5">Timestamp</th>
                          <th className="py-3 px-4">Reference Number</th>
                          <th className="py-3 px-4">Candidate</th>
                          <th className="py-3 px-4">Lookup Source</th>
                          <th className="py-3 px-5">Displayed Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2EF] text-sm">
                        {logs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#F9FBFA] transition-colors">
                            <td className="py-3.5 px-5 font-mono text-xs text-[#4A5D55] whitespace-nowrap tabular-nums">
                              {formatTimestamp(log.verifiedAt)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <Link
                                to={`/verify/${encodeURIComponent(log.referenceNumber)}`}
                                className="font-mono text-xs font-semibold text-[#0B3B2E] hover:text-[#E85D04] transition-colors"
                              >
                                {log.referenceNumber}
                              </Link>
                            </td>
                            <td className="py-3.5 px-4 text-sm font-medium text-[#111C18]">
                              {log.candidateName}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#4A5D55]">
                              {log.source === 'qr_scan' ? 'QR Code Scan' : 'Manual Search'}
                            </td>
                            <td className="py-3.5 px-5 whitespace-nowrap">
                              <StatusText status={log.outcome} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Modals */}
      <CandidateFormModal
        isOpen={formModalOpen}
        mode={formMode}
        initialRecord={editingRecord}
        existingReferenceNumbers={existingRefs}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleSaveCandidate}
      />

      <QrPreviewModal record={qrModalRecord} onClose={() => setQrModalRecord(null)} />

      <DeleteCandidateModal
        record={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteCandidate}
      />
    </div>
  );
}
