import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function PublicHeader() {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Verify Record', to: '/' },
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'Documentation', to: '/docs' },
    { label: 'Admin Portal', to: '/admin' },
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    if (to.startsWith('/#')) return false;
    return location.pathname.startsWith(to);
  };

  return (
    <header className="w-full bg-white border-b border-[#DCE5E0] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single clean line) */}
        <Link
          to="/"
          className="text-base sm:text-lg font-bold tracking-tight text-[#0B3B2E] hover:text-[#11513F] transition-colors whitespace-nowrap shrink-0"
        >
          InternVerify
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#42574F]"
        >
          {navItems.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                className="hover:text-[#0B3B2E] hover:underline underline-offset-8 decoration-[#E85D04] decoration-2 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-8 decoration-[#E85D04] decoration-2 ${
                  isActive(item.to)
                    ? 'text-[#0B3B2E] font-semibold underline'
                    : 'hover:text-[#0B3B2E]'
                }`}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/admin"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04]"
          >
            {user && isAdmin ? 'Open Dashboard' : 'Admin Sign In'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DCE5E0] text-[#0B3B2E] hover:bg-[#F2F7F5] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DCE5E0] bg-white px-4 py-4 space-y-3">
          {navItems.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#2A3D36] hover:text-[#0B3B2E]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#2A3D36] hover:text-[#0B3B2E]"
              >
                {item.label}
              </Link>
            )
          )}
          <div className="pt-2 border-t border-[#E8EFEC]">
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-[#0B3B2E] hover:bg-[#11513F] rounded-lg transition-colors"
            >
              {user && isAdmin ? 'Open Dashboard' : 'Admin Sign In'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
