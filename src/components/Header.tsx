import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { AzureSquidMark, AzureSquidWordmark } from './AzureSquidLogo';
import { useMarketplace } from '../context/MarketplaceContext';
import { useEcosystem } from '../context/EcosystemContext';
import { ROLE_META } from '../types/ecosystem';

const DOCK_SCROLL_PX = 320;
const SETTLE_EPSILON = 0.0005;

function easeInOutCubic(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Transparent 3-Zone Top Bar:
 * [Big Squid Logo top-left] — [AZURE SQUID wordmark center-top beside logo] — [Nav & Menu]
 *
 * Uses an idle-sleeping damped spring RAF loop synchronized with the hero animation
 * so the bottom-to-navbar brand glide feels flush and continuous on every scroll tick.
 */
export function Header() {
  const { pathname } = useLocation();
  const { savedIds, setSearchOpen, setMenuOpen, setListSpaceOpen, heroIntroCompleted } = useMarketplace();
  const { actor, unreadNotifications } = useEcosystem();
  const prefersReducedMotion = useReducedMotion();
  const isHome = pathname === '/';

  const logoSlotRef = useRef<HTMLAnchorElement>(null);
  const wordmarkSlotRef = useRef<HTMLAnchorElement>(null);
  const floatingLogoRef = useRef<HTMLDivElement>(null);
  const floatingWordmarkRef = useRef<HTMLDivElement>(null);
  const navZoneRef = useRef<HTMLElement>(null);
  const ctaZoneRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const logoTargetRef = useRef<{ x: number; y: number } | null>(null);
  const wordmarkTargetRef = useRef<{ x: number; y: number } | null>(null);

  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [docked, setDocked] = useState(
    () => !isHome || Boolean(prefersReducedMotion) || heroIntroCompleted
  );

  const measureTargets = useCallback(() => {
    const logoRect = logoSlotRef.current?.getBoundingClientRect();
    if (logoRect && logoRect.width > 0 && logoRect.height > 0) {
      logoTargetRef.current = {
        x: logoRect.left + logoRect.width / 2,
        y: logoRect.top + logoRect.height / 2,
      };
    }
    const wordmarkRect = wordmarkSlotRef.current?.getBoundingClientRect();
    if (wordmarkRect && wordmarkRect.width > 0 && wordmarkRect.height > 0) {
      wordmarkTargetRef.current = {
        x: wordmarkRect.left + wordmarkRect.width / 2,
        y: wordmarkRect.top + wordmarkRect.height / 2,
      };
    }
  }, []);

  const renderAtProgress = useCallback(
    (t: number) => {
      if (!isHome || prefersReducedMotion || heroIntroCompleted) {
        setDocked(true);
        return;
      }

      const clamped = Math.min(1, Math.max(0, t));
      const e = easeInOutCubic(clamped);
      const isNowDocked = clamped >= 0.996;

      setDocked((prev) => (prev !== isNowDocked ? isNowDocked : prev));

      if (!logoTargetRef.current || !wordmarkTargetRef.current) {
        measureTargets();
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;

      // Big clear squid mark + AZURE SQUID wordmark resting near the bottom-center at scrollY = 0
      const logoStartScale = isMobile ? 2.65 : 2.95;
      const logoStartX = vw / 2;
      const logoStartY = vh - (isMobile ? 165 : 195);

      const wordStartScale = isMobile ? 1.38 : 1.5;
      const wordStartX = vw / 2;
      const wordStartY = logoStartY + (isMobile ? 90 : 102);

      const logoEnd = logoTargetRef.current ?? { x: 40, y: 32 };
      const wordEnd = wordmarkTargetRef.current ?? { x: vw / 2, y: 32 };

      if (floatingLogoRef.current) {
        const lx = logoStartX + (logoEnd.x - logoStartX) * e;
        const ly = logoStartY + (logoEnd.y - logoStartY) * e;
        const lScale = logoStartScale + (1 - logoStartScale) * e;
        floatingLogoRef.current.style.opacity = isNowDocked ? '0' : '1';
        floatingLogoRef.current.style.transform = `translate3d(${lx.toFixed(2)}px, ${ly.toFixed(2)}px, 0) translate(-50%, -50%) scale(${lScale.toFixed(4)})`;
      }
      if (logoSlotRef.current) {
        logoSlotRef.current.style.opacity = isNowDocked ? '1' : '0';
      }

      if (floatingWordmarkRef.current) {
        const wx = wordStartX + (wordEnd.x - wordStartX) * e;
        const wy = wordStartY + (wordEnd.y - wordStartY) * e;
        const wScale = wordStartScale + (1 - wordStartScale) * e;
        floatingWordmarkRef.current.style.opacity = isNowDocked ? '0' : '1';
        floatingWordmarkRef.current.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, 0) translate(-50%, -50%) scale(${wScale.toFixed(4)})`;
      }
      if (wordmarkSlotRef.current) {
        wordmarkSlotRef.current.style.opacity = isNowDocked ? '1' : '0';
      }

      const linksReveal = smoothstep(0.62, 1, clamped);
      if (navZoneRef.current) {
        navZoneRef.current.style.opacity = linksReveal.toFixed(3);
        navZoneRef.current.style.transform = `translate3d(0, ${((1 - linksReveal) * -8).toFixed(2)}px, 0)`;
        navZoneRef.current.style.pointerEvents = linksReveal > 0.2 ? 'auto' : 'none';
      }
      if (ctaZoneRef.current) {
        ctaZoneRef.current.style.opacity = linksReveal.toFixed(3);
        ctaZoneRef.current.style.transform = `translate3d(0, ${((1 - linksReveal) * -8).toFixed(2)}px, 0)`;
        ctaZoneRef.current.style.pointerEvents = linksReveal > 0.2 ? 'auto' : 'none';
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = linksReveal.toFixed(3);
      }
    },
    [isHome, prefersReducedMotion, heroIntroCompleted, measureTargets]
  );

  useLayoutEffect(() => {
    measureTargets();
    const initial =
      isHome && !prefersReducedMotion && !heroIntroCompleted
        ? Math.min(1, Math.max(0, (window.scrollY || 0) / DOCK_SCROLL_PX))
        : 1;
    targetProgressRef.current = initial;
    currentProgressRef.current = initial;
    renderAtProgress(initial);
  }, [measureTargets, renderAtProgress, isHome, prefersReducedMotion, heroIntroCompleted, pathname]);

  useEffect(() => {
    if (!isHome || prefersReducedMotion || heroIntroCompleted) {
      if (navZoneRef.current) {
        navZoneRef.current.style.opacity = '1';
        navZoneRef.current.style.transform = 'none';
        navZoneRef.current.style.pointerEvents = 'auto';
      }
      if (ctaZoneRef.current) {
        ctaZoneRef.current.style.opacity = '1';
        ctaZoneRef.current.style.transform = 'none';
        ctaZoneRef.current.style.pointerEvents = 'auto';
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = '1';
      }
      return;
    }

    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = lastTimeRef.current
        ? Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000))
        : 1 / 60;
      lastTimeRef.current = now;

      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;

      if (Math.abs(diff) < SETTLE_EPSILON) {
        currentProgressRef.current = target;
        renderAtProgress(target);
        rafIdRef.current = null;
        lastTimeRef.current = 0;
        return;
      }

      const alpha = 1 - Math.exp(-10.5 * dt);
      const next = current + diff * alpha;
      currentProgressRef.current = next;
      renderAtProgress(next);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      targetProgressRef.current = Math.min(1, Math.max(0, (window.scrollY || 0) / DOCK_SCROLL_PX));
      if (rafIdRef.current === null) {
        lastTimeRef.current = 0;
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      measureTargets();
      targetProgressRef.current = Math.min(1, Math.max(0, (window.scrollY || 0) / DOCK_SCROLL_PX));
      renderAtProgress(currentProgressRef.current);
      if (Math.abs(targetProgressRef.current - currentProgressRef.current) >= SETTLE_EPSILON) {
        wakeLoop();
      }
    };

    document.fonts?.ready?.then(onResize);

    const ro = new ResizeObserver(onResize);
    if (logoSlotRef.current) ro.observe(logoSlotRef.current);
    if (wordmarkSlotRef.current) ro.observe(wordmarkSlotRef.current);

    window.addEventListener('scroll', wakeLoop, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', wakeLoop);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      ro.disconnect();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isHome, prefersReducedMotion, heroIntroCompleted, renderAtProgress, measureTargets]);

  const navItems = [
    { label: 'Explore', to: '/explore', active: pathname.startsWith('/explore') || pathname.startsWith('/listing') },
    { label: 'Locations', to: '/locations', active: pathname.startsWith('/locations') },
    { label: 'Demand Board', to: '/demands', active: pathname.startsWith('/demands') },
    {
      label: savedIds.length > 0 ? `Saved (${savedIds.length})` : 'Saved',
      to: '/saved',
      active: pathname.startsWith('/saved'),
    },
    actor
      ? {
          label: `Portal · ${ROLE_META[actor.role].shortTag}`,
          to: '/dashboard',
          active: pathname.startsWith('/dashboard'),
          badge: unreadNotifications > 0 ? unreadNotifications : undefined,
        }
      : {
          label: 'Sign In',
          to: '/login',
          active: pathname.startsWith('/login'),
        },
  ];

  const showFloatingBrand = isHome && !prefersReducedMotion && !heroIntroCompleted;

  return (
    <>
      {showFloatingBrand && (
        <>
          {/* Traveling transparent Squid Logo Mark (Bottom-center -> Top-left) */}
          <div
            ref={floatingLogoRef}
            aria-hidden={docked}
            className="fixed top-0 left-0 z-50 pointer-events-none select-none will-change-[transform,opacity]"
          >
            <AzureSquidMark className="w-11 h-11 sm:w-14 sm:h-14" />
          </div>

          {/* Traveling Syne SemiBold AZURE SQUID Wordmark (Bottom-center -> Center-top beside logo) */}
          <div
            ref={floatingWordmarkRef}
            aria-hidden={docked}
            className="fixed top-0 left-0 z-50 pointer-events-none select-none will-change-[transform,opacity]"
          >
            <AzureSquidWordmark />
          </div>
        </>
      )}

      <header
        className={
          isHome
            ? 'fixed top-0 inset-x-0 z-40 bg-transparent'
            : 'sticky top-0 z-40 bg-[#FAFAF7]/84 backdrop-blur-xl border-b border-[#0B1A30]/[0.07]'
        }
      >
        {isHome && (
          <div
            ref={backdropRef}
            aria-hidden="true"
            style={{ opacity: prefersReducedMotion || heroIntroCompleted ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 bg-[#FAFAF7]/80 backdrop-blur-xl border-b border-[#0B1A30]/[0.07] transition-none"
          />
        )}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-2 md:gap-6">
          {/* Top-Left: Big clear transparent Squid Logo */}
          <Link
            ref={logoSlotRef}
            to="/"
            aria-label="Azure Squid Home"
            style={{ opacity: showFloatingBrand && !docked ? 0 : 1 }}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] rounded-lg shrink-0"
          >
            <AzureSquidMark className="w-11 h-11 sm:w-14 sm:h-14" />
          </Link>

          {/* Center-Top beside logo: Syne SemiBold AZURE SQUID wordmark */}
          <div className="flex-1 flex items-center justify-center min-w-0">
            <Link
              ref={wordmarkSlotRef}
              to="/"
              aria-label="Azure Squid Home"
              style={{ opacity: showFloatingBrand && !docked ? 0 : 1 }}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] rounded-lg shrink-0"
            >
              <AzureSquidWordmark />
            </Link>
          </div>

          {/* Top-Right: Desktop nav links + Search (⌘K) + Gradient CTA, or Mobile Search + Menu */}
          <div className="flex items-center gap-4 shrink-0">
            <nav
              ref={navZoneRef}
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-5 text-sm font-medium will-change-[opacity,transform]"
            >
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                    item.active
                      ? 'text-[#1155CC] font-semibold'
                      : 'text-[#334155] hover:text-[#1155CC]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#0088FF] text-white font-mono text-[10px] leading-none">
                      {item.badge}
                    </span>
                  )}
                  {item.active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-gradient-to-r from-[#00D4FF] via-[#0088FF] to-[#1254E8] rounded-full"
                    />
                  )}
                </Link>
              ))}
            </nav>

            <div
              ref={ctaZoneRef}
              className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 will-change-[opacity,transform]"
            >
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search curated spaces (Command K)"
                className="inline-flex items-center justify-center gap-2 w-10 h-10 sm:w-auto sm:h-9 sm:px-2.5 rounded-xl bg-white/55 sm:bg-transparent border border-[#0B1A30]/10 sm:border-transparent text-[#0B1A30] hover:bg-[#0B1A30]/6 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
              >
                <Search className="w-[18px] h-[18px]" />
                <kbd className="hidden lg:inline-flex items-center font-mono text-[10px] tracking-wider text-[#5A687A] border border-[#E4E6E1] bg-[#FAFAF7]/75 rounded px-1.5 py-0.5">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setListSpaceOpen(true)}
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
                }}
                className="hidden lg:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white hover:brightness-105 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
              >
                List Space
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/65 backdrop-blur-md border border-[#0B1A30]/10 text-[#0B1A30] hover:bg-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
              >
                <Menu className="w-[18px] h-[18px]" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0088FF]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
