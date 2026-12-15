import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { RailCard } from './RailCard';
import type { PropertyListing, RateCadence } from '../../types/property';

interface NewListingsProps {
  listings: PropertyListing[];
  onDark?: boolean;
}

type RailFilter = 'all' | RateCadence;

export function NewListings({ listings, onDark = false }: NewListingsProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<RailFilter>('all');
  const [edges, setEdges] = useState({ start: true, end: false });

  const filtered = listings.filter((l) => tab === 'all' || l.cadence === tab);
  const shown = filtered.slice(0, 8);

  const measure = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 10,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 10,
    });
  }, []);

  useEffect(() => {
    railRef.current?.scrollTo({ left: 0 });
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tab, shown.length, measure]);

  function nudge(dir: -1 | 1) {
    const el = railRef.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * 600, behavior: calm ? 'auto' : 'smooth' });
  }

  const tabs: { key: RailFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All spaces', count: listings.length },
    {
      key: 'night',
      label: 'Nightly stays',
      count: listings.filter((l) => l.cadence === 'night').length,
    },
    {
      key: 'month',
      label: 'Monthly leases',
      count: listings.filter((l) => l.cadence === 'month').length,
    },
  ];

  const seeAllTo = tab === 'all' ? '/explore' : `/explore?cadence=${tab}`;

  return (
    <section
      aria-labelledby="newly-listed-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
        <div>
          <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC] mb-1.5">
            Featured Collection
          </p>
          <h2
            id="newly-listed-heading"
            className={`font-serif text-2xl sm:text-3xl font-semibold ${
              onDark ? 'text-[#FAFAF7]' : 'text-[#0B1A30]'
            }`}
          >
            Handpicked Sikkim stays &amp; spaces
          </h2>
          <p className={`text-sm mt-1 ${onDark ? 'text-[#FAFAF7]/80' : 'text-[#334155]'}`}>
            Click any card to open full specifications, house rules, host bio, and direct WhatsApp booking.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={seeAllTo}
            className={`text-sm font-semibold mr-2 whitespace-nowrap ${
              onDark ? 'text-[#00D4FF] hover:text-white' : 'text-[#1155CC] hover:text-[#0B1A30]'
            }`}
          >
            See all
          </Link>
          <button
            type="button"
            onClick={() => nudge(-1)}
            disabled={edges.start}
            aria-label="Scroll listings left"
            className={`w-9 h-9 rounded-full border inline-flex items-center justify-center disabled:opacity-35 transition-colors cursor-pointer ${
              onDark
                ? 'border-[#FAFAF7]/25 bg-[#0B1A30]/85 text-[#FAFAF7] hover:border-[#00D2FF]'
                : 'border-[#0B1A30]/15 bg-[#FAFAF7] text-[#0B1A30] hover:border-[#0088FF]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            disabled={edges.end}
            aria-label="Scroll listings right"
            className={`w-9 h-9 rounded-full border inline-flex items-center justify-center disabled:opacity-35 transition-colors cursor-pointer ${
              onDark
                ? 'border-[#FAFAF7]/25 bg-[#0B1A30]/85 text-[#FAFAF7] hover:border-[#00D2FF]'
                : 'border-[#0B1A30]/15 bg-[#FAFAF7] text-[#0B1A30] hover:border-[#0088FF]'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Gliding underline cadence tabs */}
      <div
        className={`flex items-center gap-6 border-b mb-6 overflow-x-auto no-scrollbar ${
          onDark ? 'border-[#FAFAF7]/20' : 'border-[#0B1A30]/12'
        }`}
        role="group"
        aria-label="Filter handpicked collections by stay cadence"
      >
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(t.key)}
              className={`relative py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? onDark
                    ? 'font-semibold text-[#00D4FF]'
                    : 'font-semibold text-[#1155CC]'
                  : onDark
                  ? 'font-medium text-[#FAFAF7]/70 hover:text-white'
                  : 'font-medium text-[#334155] hover:text-[#0B1A30]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  active
                    ? onDark
                      ? 'text-[#00D4FF]'
                      : 'text-[#1155CC]'
                    : onDark
                    ? 'text-[#FAFAF7]/50'
                    : 'text-[#5A687A]'
                }`}
              >
                ({t.count})
              </span>
              {active && (
                <motion.span
                  layoutId="rail-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] ${
                    onDark ? 'bg-[#00D4FF]' : 'bg-gradient-to-r from-[#00D4FF] via-[#0088FF] to-[#1254E8]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        ref={railRef}
        onScroll={measure}
        className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory no-scrollbar"
      >
        {shown.map((listing) => (
          <RailCard key={listing.id} listing={listing} />
        ))}

        <Link
          to={seeAllTo}
          className="w-[220px] shrink-0 snap-start rounded-2xl border border-dashed border-[#0088FF]/40 bg-[#0B1A30] hover:bg-[#132846] text-[#FAFAF7] p-6 flex flex-col justify-between transition-colors"
        >
          <span className="w-10 h-10 rounded-full bg-[#0088FF] text-white inline-flex items-center justify-center">
            <ArrowRight className="w-5 h-5" />
          </span>
          <div>
            <strong className="font-serif text-lg block">See all {filtered.length}</strong>
            <span className="text-xs text-[#FAFAF7]/75">
              Browse full catalog &amp; filters
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
