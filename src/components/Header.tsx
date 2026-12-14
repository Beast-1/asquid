import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { AzureSquidLogo } from './AzureSquidLogo';
import { useMarketplace } from '../context/MarketplaceContext';

/**
 * 3-Zone Top Bar Contract:
 * [Single-line Brand Wordmark] — [4 single-line nav links] — [1 primary CTA]
 */
export function Header() {
  const { pathname } = useLocation();
  const { savedIds, setMenuOpen, setListSpaceOpen } = useMarketplace();

  const navItems = [
    { label: 'Explore', to: '/explore', active: pathname.startsWith('/explore') || pathname.startsWith('/listing') },
    { label: 'Locations', to: '/locations', active: pathname.startsWith('/locations') },
    { label: 'Demand Board', to: '/demands', active: pathname.startsWith('/demands') },
    {
      label: savedIds.length > 0 ? `Shortlist (${savedIds.length})` : 'Shortlist',
      to: '/saved',
      active: pathname.startsWith('/saved'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF7]/95 backdrop-blur-md border-b border-[#0B1A30]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line brand wordmark only */}
        <Link
          to="/"
          aria-label="Azure Squid Properties Home"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] rounded-lg whitespace-nowrap shrink-0"
        >
          <AzureSquidLogo />
        </Link>

        {/* Zone 2: 4 concise single-line text links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                item.active
                  ? 'text-[#0B1A30] font-semibold'
                  : 'text-[#0B1A30]/70 hover:text-[#0B1A30]'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#0088FF] rounded-full"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA on desktop + mobile 44x44px drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setListSpaceOpen(true)}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            List Space
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#0B1A30]/15 text-[#0B1A30] hover:bg-[#F5F4EE] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
