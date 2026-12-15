import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer className="w-full bg-white border-t border-[#DCE5E0] mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E7EEEA]">
          <div className="md:col-span-6 space-y-3">
            <p className="text-base font-bold tracking-tight text-[#0B3B2E]">
              InternVerify
            </p>
            <p className="text-sm font-medium text-[#E85D04]">Where Data Meets Intelligence</p>
            <p className="text-sm text-[#4A5D55] max-w-md leading-relaxed">
              An educational demonstration portal showcasing unique QR-code credential lookup,
              real-time database validation, and authenticated administrator management.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#0B3B2E]">Portal Navigation</p>
            <ul className="space-y-2 text-sm text-[#4A5D55]">
              <li>
                <Link to="/" className="hover:text-[#0B3B2E] transition-colors">
                  Reference Verification
                </Link>
              </li>
              <li>
                <Link to="/docs" className="hover:text-[#0B3B2E] transition-colors">
                  Schema &amp; Deployment Docs
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#0B3B2E] transition-colors">
                  Administrator Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#0B3B2E]">Demonstration Policy</p>
            <p className="text-xs text-[#546860] leading-relaxed">
              DEMO — NOT AN OFFICIAL VERIFICATION SERVICE. Records shown in this portal are created
              strictly for educational testing and do not confer official employment or academic
              certification.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5E736B]">
          <p>© {new Date().getFullYear()} InternVerify. Educational demonstration use only.</p>
          <p className="font-mono tabular-nums">Default demo record expiry: 31 December 2032</p>
        </div>
      </div>
    </footer>
  );
}
