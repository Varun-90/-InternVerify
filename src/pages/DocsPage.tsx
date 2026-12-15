import { Link } from 'react-router-dom';
import { ArrowLeft, Database, FileCode2, Lock, Rocket } from 'lucide-react';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';

const POSTGRES_REFERENCE_SQL = `-- Reference PostgreSQL / Supabase schema (also included in docs/database-schema.sql)
CREATE TABLE IF NOT EXISTS internship_certificates (
  record_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number  VARCHAR(48) NOT NULL UNIQUE,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(160) NOT NULL,
  position          VARCHAR(140) NOT NULL,
  start_date        DATE NOT NULL,
  end_date          DATE,
  expiry_date       DATE NOT NULL DEFAULT DATE '2032-12-31',
  status            VARCHAR(16) NOT NULL CHECK (status IN ('active', 'completed', 'expired', 'revoked')),
  created_by        TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verification_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number  VARCHAR(48) NOT NULL REFERENCES internship_certificates(reference_number) ON DELETE CASCADE,
  candidate_name    VARCHAR(120) NOT NULL,
  source            VARCHAR(20) NOT NULL CHECK (source IN ('qr_scan', 'manual_search')),
  outcome           VARCHAR(16) NOT NULL CHECK (outcome IN ('active', 'completed', 'expired', 'revoked')),
  verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;

const ENV_EXAMPLE_SNIPPET = `# .env.example — Never commit secrets or service-role keys
APP_URL="https://your-deployment-url.vercel.app"
VITE_APP_NAME="InternVerify"

# For Vercel deployments using your own Firebase project:
VITE_FIREBASE_API_KEY="your-web-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="1234567890"
VITE_FIREBASE_APP_ID="1:1234567890:web:abcdef"
# Leave blank to use the "(default)" Firestore database
VITE_FIREBASE_DATABASE_ID=""`;

export function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#111C18]">
      <DemoNoticeBanner />
      <PublicHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5D55] hover:text-[#0B3B2E] transition-colors mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Verification Portal
          </Link>

          <p className="text-xs font-mono font-semibold text-[#E85D04] mb-2">
            Technical Architecture &amp; Deployment Reference
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B3B2E] [text-wrap:balance]">
            Database schema, security model, and deployment documentation
          </h1>
          <p className="mt-3 text-base text-[#4A5D55] leading-relaxed max-w-3xl">
            Complete reference for the live Firestore database backing this educational portal,
            paired with an equivalent PostgreSQL / Supabase SQL schema and production deployment
            checklist.
          </p>
        </div>

        {/* Section 1: Live Firestore Data Architecture */}
        <section className="bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#0B3B2E]">
            <Database className="w-5 h-5 shrink-0 text-[#E85D04]" />
            <h2 className="text-xl font-bold">01. Live Firestore Collections &amp; Invariants</h2>
          </div>

          <p className="text-sm text-[#4A5D55] leading-relaxed">
            The running portal persists records in Cloud Firestore using three tightly governed
            collections defined in <code className="font-mono text-[#0B3B2E]">firebase-blueprint.json</code>{' '}
            and enforced by <code className="font-mono text-[#0B3B2E]">firestore.rules</code>:
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE5E0] text-xs text-[#546860]">
                  <th className="py-3 pr-4 font-semibold">Collection Path</th>
                  <th className="py-3 pr-4 font-semibold">Public Access</th>
                  <th className="py-3 pr-4 font-semibold">Admin Access</th>
                  <th className="py-3 font-semibold">Key Integrity Constraints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFEC] text-[#263831]">
                <tr>
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#0B3B2E]">
                    /certificates/&#123;referenceNumber&#125;
                  </td>
                  <td className="py-3.5 pr-4">Exact-match get only</td>
                  <td className="py-3.5 pr-4">List, create, update, delete</td>
                  <td className="py-3.5">
                    Unique uppercase reference key, immutable recordId &amp; createdAt, server
                    timestamps
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#0B3B2E]">
                    /verificationLogs/&#123;logId&#125;
                  </td>
                  <td className="py-3.5 pr-4">Create only for valid refs</td>
                  <td className="py-3.5 pr-4">Get, list, delete</td>
                  <td className="py-3.5">
                    Immutable (no updates), verifies parent certificate exists via{' '}
                    <code className="font-mono text-xs">exists()</code>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#0B3B2E]">
                    /admins/&#123;adminUid&#125;
                  </td>
                  <td className="py-3.5 pr-4">Denied</td>
                  <td className="py-3.5 pr-4">Get, list, create, delete</td>
                  <td className="py-3.5">
                    Requires verified email token; prevents self-assigned privilege escalation
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Reference PostgreSQL / Supabase SQL Schema */}
        <section className="bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[#0B3B2E]">
            <FileCode2 className="w-5 h-5 shrink-0 text-[#E85D04]" />
            <h2 className="text-xl font-bold">
              02. Reference PostgreSQL / Supabase Relational Schema
            </h2>
          </div>
          <p className="text-sm text-[#4A5D55] leading-relaxed">
            For teams deploying this architecture alongside a standalone PostgreSQL or Supabase
            backend, the complete SQL schema (including Row Level Security policies) is also
            delivered in <code className="font-mono text-[#0B3B2E]">docs/database-schema.sql</code>.
          </p>
          <pre className="bg-[#06211A] text-[#E6F0EC] rounded-xl p-5 overflow-x-auto text-xs font-mono leading-relaxed">
            <code>{POSTGRES_REFERENCE_SQL}</code>
          </pre>
        </section>

        {/* Section 3: Security & Environment Variables */}
        <section className="bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[#0B3B2E]">
            <Lock className="w-5 h-5 shrink-0 text-[#E85D04]" />
            <h2 className="text-xl font-bold">03. Security Boundaries &amp; Environment Variables</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-[#4A5D55] list-disc pl-5">
            <li>
              Administrator authentication uses verified Google sign-in via Firebase Auth — zero
              hardcoded passwords or service-role keys exist in frontend bundles.
            </li>
            <li>
              Public verification pages are strictly read-only and never allow collection-wide
              enumeration of candidate emails or records.
            </li>
            <li>
              Every QR code encodes the candidate&apos;s unique{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">/verify/:referenceNumber</code> URL
              with high error correction (level H) and embeds the reference number below the matrix.
            </li>
          </ul>
          <pre className="bg-[#F2F7F5] border border-[#DCE5E0] text-[#0B3B2E] rounded-xl p-5 overflow-x-auto text-xs font-mono leading-relaxed">
            <code>{ENV_EXAMPLE_SNIPPET}</code>
          </pre>
        </section>

        {/* Section 4: Setup & Deployment */}
        <section className="bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[#0B3B2E]">
            <Rocket className="w-5 h-5 shrink-0 text-[#E85D04]" />
            <h2 className="text-xl font-bold">04. Local Setup &amp; Deployment Instructions</h2>
          </div>
          <ol className="space-y-2.5 text-sm text-[#4A5D55] list-decimal pl-5 leading-relaxed">
            <li>
              Install dependencies with <code className="font-mono text-xs text-[#0B3B2E]">npm install</code>.
            </li>
            <li>
              Start the local development server on port 3000 via{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">npm run dev</code>.
            </li>
            <li>
              Deploy security rules to Firebase Firestore using{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">firestore.rules</code> and review
              the admin email allowlist before sharing broadly.
            </li>
            <li>
              Build the production bundle with{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">npm run build</code> and deploy
              the <code className="font-mono text-xs text-[#0B3B2E]">dist/</code> output to Vercel,
              Firebase Hosting, or Cloud Run with SPA fallback routing to{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">index.html</code> so deep links like{' '}
              <code className="font-mono text-xs text-[#0B3B2E]">/verify/DEMO-2026-001</code> resolve cleanly.
            </li>
          </ol>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
