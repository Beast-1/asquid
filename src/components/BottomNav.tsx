import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, LayoutDashboard, Menu, Search } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useEcosystem } from '../context/EcosystemContext';

/**
 * Floating glassmorphic mobile bottom navigation bar.
 * Yields on /listing/:id for sticky Enquire CTA, and on `/` stays hidden at
 * scrollY = 0 so the opening screen remains unobstructed.
 */
export function BottomNav() {
  const { pathname } = useLocation();
  const { savedIds, setSearchOpen, setMenuOpen } = useMarketplace();
  const { actor, unreadNotifications } = useEcosystem();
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
  const isPortal = pathname.startsWith('/dashboard');

  return (
    <div
      aria-hidden={!isInteractive}
      style={
        isHome && !prefersReducedMotion
          ? {
              opacity: homeReveal,
              transform: `translate3d(0, ${(1 - homeReveal) * 20}px, 0)`,
              pointerEvents: isInteractive ? 'auto' : 'none',
            }
          : undefined
      }
      className="md:hidden fixed bottom-2.5 inset-x-3 z-30 pb-safe"
    >
      <nav
        aria-label="Mobile Navigation"
        className="h-[60px] grid grid-cols-5 items-center px-1.5 rounded-2xl bg-white/78 backdrop-blur-2xl backdrop-saturate-150 border border-white/85 shadow-[0_14px_34px_-12px_rgba(11,26,48,0.24),inset_0_1px_0_rgba(255,255,255,0.92)]"
      >
        <Link
          to="/"
          tabIndex={isInteractive ? undefined : -1}
          className={`relative h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium transition-colors ${
            pathname === '/'
              ? 'text-[#1155CC] font-semibold bg-[#0088FF]/[0.08]'
              : 'text-[#334155]'
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span>Home</span>
        </Link>

        <button
          type="button"
          tabIndex={isInteractive ? undefined : -1}
          onClick={() => setSearchOpen(true)}
          className="h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium text-[#334155] hover:bg-[#0B1A30]/[0.04] cursor-pointer"
        >
          <Search className="w-[18px] h-[18px]" />
          <span>Search</span>
        </button>

        <Link
          to={actor ? '/dashboard' : '/login'}
          tabIndex={isInteractive ? undefined : -1}
          className={`relative h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-semibold transition-all ${
            isPortal || pathname.startsWith('/login')
              ? 'text-white bg-[#0B1A30] shadow-sm'
              : 'text-[#0B1A30] bg-[#0088FF]/10 border border-[#0088FF]/20'
          }`}
        >
          <div className="relative">
            <LayoutDashboard
              className={`w-[18px] h-[18px] ${
                isPortal || pathname.startsWith('/login') ? 'text-[#00D4FF]' : 'text-[#1155CC]'
              }`}
            />
            {actor && unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#0088FF]" />
            )}
          </div>
          <span>{actor ? 'Portal' : 'Sign In'}</span>
        </Link>

        <Link
          to="/saved"
          tabIndex={isInteractive ? undefined : -1}
          className={`relative h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium transition-colors ${
            pathname === '/saved'
              ? 'text-[#1155CC] font-semibold bg-[#0088FF]/[0.08]'
              : 'text-[#334155]'
          }`}
        >
          <Heart className={`w-[18px] h-[18px] ${savedIds.length > 0 && pathname === '/saved' ? 'fill-current' : ''}`} />
          <span>Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ''}</span>
        </Link>

        <button
          type="button"
          tabIndex={isInteractive ? undefined : -1}
          onClick={() => setMenuOpen(true)}
          className="h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium text-[#334155] hover:bg-[#0B1A30]/[0.04] cursor-pointer"
        >
          <Menu className="w-[18px] h-[18px]" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
