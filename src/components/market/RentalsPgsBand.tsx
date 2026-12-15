import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShieldCheck } from 'lucide-react';
import { GlidingDeckStage } from './GlidingDeckStage';
import { PhotoCarousel } from './PhotoCarousel';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR, formatListingPrice, isMonthlyListing } from '../../lib/api';
import { SHORT_CATEGORY_LABELS, type PropertyListing } from '../../types/property';

type MonthlyTabKey = 'all' | 'pg' | 'residential';

interface RentalsPgsBandProps {
  properties: PropertyListing[];
}

export function RentalsPgsBand({ properties }: RentalsPgsBandProps) {
  const { savedIds, toggleSaved } = useMarketplace();
  const [tab, setTab] = useState<MonthlyTabKey>('all');

  const monthlyListings = useMemo(() => {
    const items = properties.filter(isMonthlyListing);
    // Prioritize PGs & student/professional flats ahead of commercial retail
    return [...items].sort((a, b) => {
      const rank = (c: PropertyListing['category']) =>
        c === 'pg' ? 0 : c === 'residential' ? 1 : 2;
      return rank(a.category) - rank(b.category);
    });
  }, [properties]);

  const filtered = useMemo(() => {
    if (tab === 'pg') return monthlyListings.filter((p) => p.category === 'pg');
    if (tab === 'residential') {
      return monthlyListings.filter((p) => p.category === 'residential');
    }
    return monthlyListings;
  }, [monthlyListings, tab]);

  const tabs: { key: MonthlyTabKey; label: string }[] = [
    { key: 'all', label: 'All Monthly' },
    { key: 'pg', label: 'PGs & Student Rooms' },
    { key: 'residential', label: 'Long-Term Flats' },
  ];

  return (
    <div id="monthly-pgs" className="scroll-mt-20">
      <GlidingDeckStage
        items={filtered}
        getKey={(item) => item.id}
        resetKey={tab}
        visibleDesktop={3}
        visibleTablet={2}
        stepVh={30}
        deckMinHeightClass="min-h-[410px] sm:min-h-[422px]"
        sectionClassName="bg-[#FAFAF7]/72 backdrop-blur-[2px] border-t border-[#0B1A30]/10"
        ariaLabelledBy="monthly-pgs-heading"
        cardAriaNoun="monthly rental"
        renderHeader={(controls) => (
          <div className="space-y-2 pb-4">
            <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC]">
              Verified Long-Term Rentals &amp; PGs
            </p>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h2
                  id="monthly-pgs-heading"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30] leading-tight"
                >
                  Zero-brokerage PGs, student rooms &amp; monthly flats
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Transparent monthly rent, clear refundable deposits, fiber Wi-Fi, and walkable access to campuses and town centres.
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {controls}
                <Link
                  to="/explore?cadence=month"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1155CC] hover:text-[#0B1A30] transition-colors whitespace-nowrap"
                >
                  <span>All monthly rentals</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
        renderAboveDeck={
          <div
            role="tablist"
            aria-label="Filter monthly rentals and PGs"
            className="flex items-center gap-5 sm:gap-6 border-b border-[#E4E6E1] mb-6 overflow-x-auto no-scrollbar"
          >
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.key)}
                  className={`relative min-h-[42px] py-2 text-xs sm:text-sm inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'font-semibold text-[#0B1A30]'
                      : 'font-medium text-[#5A687A] hover:text-[#1155CC]'
                  }`}
                >
                  <span>{t.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#00D4FF] via-[#0088FF] to-[#1254E8]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        }
        renderCard={(listing, idx) => {
          const isSaved = savedIds.includes(listing.id);
          const href = `/listing/${listing.id}`;
          const urls = [listing.imageUrl, ...listing.secondaryImages];
          const price = formatListingPrice(listing.rate, listing.cadence);

          const practicalitySpecs = [
            listing.mealsIncluded ? 'Meals Included' : `${listing.bedrooms ?? 1} BHK`,
            listing.fiberSpeedMbps ? `${listing.fiberSpeedMbps} Mbps Fiber` : `${listing.elevationFt.toLocaleString('en-IN')} ft`,
            listing.distanceTag ?? listing.minimumStay.split('·')[0].trim(),
          ].join(' · ');

          return (
            <article className="group h-full bg-white/95 border border-[#0B1A30]/10 rounded-2xl overflow-hidden flex flex-col shadow-[0_10px_30px_-18px_rgba(11,26,48,0.14)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_38px_-18px_rgba(11,26,48,0.2)] hover:border-[#0088FF]/45">
              <div className="relative bg-[#0B1A30]">
                <PhotoCarousel
                  urls={urls}
                  alt={listing.title}
                  to={href}
                  eager={idx < 2}
                  aspectClass="aspect-[16/10]"
                />

                <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0B1A30]/82 backdrop-blur-sm text-[#FAFAF7] text-[10px] font-medium pointer-events-none">
                  <ShieldCheck className="w-3 h-3 text-[#00D2FF]" />
                  <span>{listing.zeroBrokerage ? 'Zero-Brokerage · Verified Owner' : 'Verified Owner'}</span>
                </span>

                <button
                  type="button"
                  onClick={() => toggleSaved(listing.id)}
                  aria-label={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
                  aria-pressed={isSaved}
                  className={`absolute top-2.5 right-2.5 z-10 w-11 h-11 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#B4532A] text-white'
                      : 'bg-[#FAFAF7]/92 text-[#0B1A30] hover:bg-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                </button>
              </div>

              <Link to={href} className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#334155] leading-snug">
                    <span className="font-semibold text-[#1155CC]">
                      {SHORT_CATEGORY_LABELS[listing.category]}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{listing.locality}</span>
                  </p>

                  <h3 className="font-serif text-lg font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug line-clamp-1">
                    {listing.title}
                  </h3>

                  <div className="pt-0.5 flex items-baseline justify-between gap-3">
                    <p className="text-xs text-[#5A687A] tabular-nums truncate">
                      {practicalitySpecs}
                    </p>

                    <p className="font-mono text-sm sm:text-base font-semibold tabular-nums text-[#0B1A30] shrink-0">
                      {price.amount}
                      <span className="font-sans text-[11px] font-normal text-[#5A687A]">
                        {price.unit}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E6E1] flex items-center justify-between gap-2 text-xs">
                  <span className="text-xs tabular-nums text-[#1E4D3B] font-medium truncate">
                    {listing.securityDeposit > 0
                      ? `Deposit ${formatINR(listing.securityDeposit)} · Refundable`
                      : 'Zero security deposit'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1155CC] shrink-0">
                    <span>View details</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </article>
          );
        }}
      />
    </div>
  );
}
