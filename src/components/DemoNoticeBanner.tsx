import { AlertTriangle } from 'lucide-react';

export function DemoNoticeBanner() {
  return (
    <div
      role="status"
      className="w-full bg-[#06211A] text-white border-b border-[#11513F]/50 no-print"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-center gap-2.5 text-center">
        <AlertTriangle className="w-3.5 h-3.5 text-[#F47A29] shrink-0" aria-hidden="true" />
        <p className="text-xs font-mono tracking-wide text-[#E6F0EC] leading-snug">
          DEMO — NOT AN OFFICIAL VERIFICATION SERVICE
          <span className="hidden sm:inline text-[#9BB6AC]">
            {' '}
            · Educational demonstration of QR-based internship credential verification
          </span>
        </p>
      </div>
    </div>
  );
}
