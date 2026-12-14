import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, Menu, Plus, Search } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

/**
 * Thumb-zone mobile bottom navigation (56px + safe-area inset).
 * Automatically yields on /listing/:id so ListingDetail's sticky WhatsApp CTA
 * sits cleanly at bottom-0 without double-stacked bars.
 */
export function BottomNav() {
  const { pathname } = useLocation();
  const { savedIds, setSearchOpen, setMenuOpen, setListSpaceOpen } = useMarketplace();

  if (pathname.startsWith('/listing/')) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAFAF7]/95 backdrop-blur-md border-t border-[#0B1A30]/12 pb-safe"
    >
      <div className="h-14 grid grid-cols-5 items-center px-1">
        <Link
          to="/"
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            pathname === '/' ? 'text-[#0088FF] font-semibold' : 'text-[#0B1A30]/70'
          }`}
        >
          {pathname === '/' && (
            <span aria-hidden="true" className="absolute top-0 w-6 h-0.5 bg-[#0088FF] rounded-full" />
          )}
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#0B1A30]/70 cursor-pointer"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => setListSpaceOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#0B1A30] cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-[#0088FF] text-white inline-flex items-center justify-center shadow-sm">
            <Plus className="w-4 h-4" />
          </span>
          <span>List</span>
        </button>

        <Link
          to="/saved"
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            pathname === '/saved' ? 'text-[#0088FF] font-semibold' : 'text-[#0B1A30]/70'
          }`}
        >
          {pathname === '/saved' && (
            <span aria-hidden="true" className="absolute top-0 w-6 h-0.5 bg-[#0088FF] rounded-full" />
          )}
          <Heart className="w-5 h-5" />
          <span>
            Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ''}
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#0B1A30]/70 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
