import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, Menu, Plus, Search } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useMarketplace } from '../context/MarketplaceContext';

/**
 * Thumb-zone mobile bottom navigation (56px + safe-area inset).
 * Yields on /listing/:id for sticky WhatsApp CTA, and on `/` stays hidden at
 * scrollY = 0 so the entire opening screen is pure off-white with the centered logo.
 */
export function BottomNav() {
  const { pathname } = useLocation();
  const { savedIds, setSearchOpen, setMenuOpen, setListSpaceOpen } = useMarketplace();
  const prefersReducedMotion = useReducedMotion();
  const isHome = pathname === '/';

  const [homeReveal, setHomeReveal] = useState(() => (isHome && !prefersReducedMotion ? 0 : 1));

  useEffect(() => {
    if (!isHome || prefersReducedMotion) {
      setHomeReveal(1);
      return;
    }

    const updateReveal = () => {
      const y = window.scrollY || 0;
      const ratio = Math.min(1, Math.max(0, (y - 240) / 240));
      setHomeReveal(ratio);
    };

    updateReveal();
    window.addEventListener('scroll', updateReveal, { passive: true });
    return () => window.removeEventListener('scroll', updateReveal);
  }, [isHome, prefersReducedMotion]);

  if (pathname.startsWith('/listing/')) {
    return null;
  }

  const isInteractive = !isHome || prefersReducedMotion || homeReveal > 0.12;

  return (
    <nav
      aria-label="Mobile Navigation"
      aria-hidden={!isInteractive}
      style={
        isHome && !prefersReducedMotion
          ? {
              opacity: homeReveal,
              transform: `translate3d(0, ${(1 - homeReveal) * 18}px, 0)`,
              pointerEvents: isInteractive ? 'auto' : 'none',
            }
          : undefined
      }
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAFAF7]/92 backdrop-blur-xl border-t border-[#E4E6E1] pb-safe"
    >
      <div className="h-14 grid grid-cols-5 items-center px-1">
        <Link
          to="/"
          tabIndex={isInteractive ? undefined : -1}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            pathname === '/' ? 'text-[#1155CC] font-semibold' : 'text-[#334155]'
          }`}
        >
          {pathname === '/' && (
            <span aria-hidden="true" className="absolute top-0 w-6 h-0.5 bg-gradient-to-r from-[#00D4FF] via-[#0088FF] to-[#1254E8] rounded-full" />
          )}
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>

        <button
          type="button"
          tabIndex={isInteractive ? undefined : -1}
          onClick={() => setSearchOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#334155] cursor-pointer"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        <button
          type="button"
          tabIndex={isInteractive ? undefined : -1}
          onClick={() => setListSpaceOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#0B1A30] cursor-pointer"
        >
          <span
            style={{
              backgroundImage: 'linear-gradient(135deg, #00D4FF 0%, #0088FF 52%, #1254E8 100%)',
            }}
            className="w-7 h-7 rounded-full text-white inline-flex items-center justify-center shadow-sm"
          >
            <Plus className="w-4 h-4" />
          </span>
          <span>List</span>
        </button>

        <Link
          to="/saved"
          tabIndex={isInteractive ? undefined : -1}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            pathname === '/saved' ? 'text-[#1155CC] font-semibold' : 'text-[#334155]'
          }`}
        >
          {pathname === '/saved' && (
            <span aria-hidden="true" className="absolute top-0 w-6 h-0.5 bg-gradient-to-r from-[#00D4FF] via-[#0088FF] to-[#1254E8] rounded-full" />
          )}
          <Heart className="w-5 h-5" />
          <span>
            Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ''}
          </span>
        </Link>

        <button
          type="button"
          tabIndex={isInteractive ? undefined : -1}
          onClick={() => setMenuOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#334155] cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
