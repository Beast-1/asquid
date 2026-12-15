import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Clock, MapPin, Search, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { addRecentSearch, formatListingRateLine, getRecentSearches, type RecentSearch } from '../../lib/api';
import { SHORT_CATEGORY_LABELS } from '../../types/property';

export function SearchOverlay() {
  const navigate = useNavigate();
  const { searchOpen, setSearchOpen, properties } = useMarketplace();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Global Cmd+K / Ctrl+K shortcut + Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      } else if (e.key === 'Escape' && searchOpen) {
        e.preventDefault();
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen]);

  // Lock body scroll & focus input when open
  useEffect(() => {
    if (!searchOpen) return;
    setRecent(getRecentSearches());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [searchOpen]);

  const matchingSpaces = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return properties.slice(0, 4);
    return properties
      .filter((p) => {
        const hay = [
          p.title,
          p.subtitle,
          p.locality,
          p.subLocality ?? '',
          p.clusterId,
          p.distanceTag ?? '',
          p.plotSizeLabel ?? '',
          p.roadAccess ?? '',
          SHORT_CATEGORY_LABELS[p.category],
          ...p.amenities,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(needle);
      })
      .slice(0, 6);
  }, [properties, query]);

  const localityCounts = useMemo(() => {
    const map = new Map<string, number>();
    properties.forEach((p) => {
      map.set(p.locality, (map.get(p.locality) ?? 0) + 1);
    });
    const needle = query.trim().toLowerCase();
    return [...map.entries()]
      .filter(([name]) => !needle || name.toLowerCase().includes(needle))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6);
  }, [properties, query]);

  function goPlace(place?: string) {
    const targetQuery = (place ?? query).trim();
    const sp = new URLSearchParams();
    if (targetQuery) {
      if (place) sp.set('locality', place);
      else sp.set('q', targetQuery);
    }
    const to = `/explore${sp.toString() ? `?${sp.toString()}` : ''}`;
    if (targetQuery) {
      addRecentSearch({ label: place ? `Spaces in ${place}` : targetQuery, to });
    }
    setSearchOpen(false);
    navigate(to);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) {
      goPlace();
      return;
    }
    if (matchingSpaces.length === 1) {
      setSearchOpen(false);
      navigate(`/listing/${matchingSpaces[0].id}`);
      return;
    }
    goPlace();
  }

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Command search across Sikkim & Darjeeling spaces"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[#FAFAF7]/96 backdrop-blur-2xl overflow-y-auto"
        >
          <div className="max-w-3xl mx-auto px-5 sm:px-8 pt-6 pb-20 min-h-full flex flex-col">
            {/* Minimal Top Bar */}
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E4E6E1]">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                Command Search · Sikkim &amp; Darjeeling
              </p>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search overlay"
                className="inline-flex items-center gap-2 min-h-[44px] px-2 -mr-2 text-xs font-mono uppercase tracking-[0.14em] text-[#5A687A] hover:text-[#0B1A30] cursor-pointer"
              >
                <span className="hidden sm:inline">ESC</span>
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean Command Input */}
            <form onSubmit={handleSubmit} className="pt-8 pb-6 border-b border-[#E4E6E1]">
              <div className="flex items-center gap-3">
                <Search className="w-5 h-5 text-[#1155CC] shrink-0" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Gangtok, Pelling, fiber speed, cottage..."
                  aria-label="Search by space name, locality, or keyword"
                  className="w-full bg-transparent text-base sm:text-2xl font-display font-medium tracking-[-0.02em] text-[#0B1A30] placeholder:text-[#5A687A]/60 focus:outline-none"
                />
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-xs font-mono uppercase tracking-[0.14em] text-[#5A687A] hover:text-[#0B1A30] px-2 py-1 cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="submit"
                  style={{
                    backgroundImage:
                      'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
                  }}
                  className="min-h-[44px] px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] font-mono text-white rounded-lg hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Results & Curated Jumps */}
            <div className="pt-8 space-y-8 flex-1">
              {recent.length > 0 && !query.trim() && (
                <section className="space-y-2.5">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                    Recent
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {recent.slice(0, 4).map((r) => (
                      <button
                        key={r.to}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(r.to);
                        }}
                        className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0B1A30] bg-[#F3F2EC] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-[#1155CC]" />
                        <span>{r.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                    {query.trim() ? 'Matching Spaces' : 'Curated Portfolio'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => goPlace()}
                    className="text-xs font-medium text-[#1155CC] hover:text-[#0B1A30] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Browse all ({properties.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {matchingSpaces.length > 0 ? (
                  <ul className="divide-y divide-[#E4E6E1] border-y border-[#E4E6E1]">
                    {matchingSpaces.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/listing/${item.id}`);
                          }}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F3F2EC]/70 px-2 -mx-2 rounded-lg transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-12 h-12 rounded-lg object-cover bg-[#0B1A30] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-serif text-base font-medium text-[#0B1A30] group-hover:text-[#1155CC] truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#5A687A] truncate">
                                {SHORT_CATEGORY_LABELS[item.category]} · {item.locality}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-[#0B1A30] shrink-0">
                            {formatListingRateLine(item.rate, item.cadence)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#334155] py-4">
                    No direct space match for &ldquo;{query.trim()}&rdquo;. Press Enter to search the full catalog.
                  </p>
                )}
              </section>

              <section className="space-y-3">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                  {query.trim() ? 'Matching Corridors' : 'Sikkim & Darjeeling Localities'}
                </h3>
                {localityCounts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {localityCounts.map(([name, count]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => goPlace(name)}
                        className="min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#F3F2EC]/80 border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg text-left cursor-pointer transition-colors"
                      >
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0B1A30] truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#0088FF] shrink-0" />
                          <span className="truncate">{name}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#5A687A] shrink-0">
                          {count}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
