import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShieldCheck } from 'lucide-react';
import { GlidingDeckStage } from './GlidingDeckStage';
import { PhotoCarousel } from './PhotoCarousel';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatListingPrice, isSaleListing } from '../../lib/api';
import type { PropertyListing } from '../../types/property';

interface PlotsHeritageBandProps {
  properties: PropertyListing[];
}

export function PlotsHeritageBand({ properties }: PlotsHeritageBandProps) {
  const { savedIds, toggleSaved, openListSpace } = useMarketplace();

  const saleListings = useMemo(
    () => properties.filter(isSaleListing),
    [properties]
  );

  return (
    <div id="plots-heritage" className="scroll-mt-20">
      <GlidingDeckStage
        items={saleListings}
        getKey={(item) => item.id}
        visibleDesktop={3}
        visibleTablet={2}
        stepVh={30}
        deckMinHeightClass="min-h-[410px] sm:min-h-[424px]"
        sectionClassName="bg-[#FAFAF7]/82 backdrop-blur-sm border-t border-[#0B1A30]/10"
        ariaLabelledBy="plots-heritage-heading"
        cardAriaNoun="land or heritage home"
        renderHeader={(controls) => (
          <div className="space-y-2 pb-6 sm:pb-7">
            <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC]">
              Plots &amp; Heritage Homes for Sale
            </p>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h2
                  id="plots-heritage-heading"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30] leading-tight"
                >
                  Surveyed mountain land &amp; restoration architecture
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Every parcel and heritage homestead lists measured plot area, road width, title status, and restoration potential upfront.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                {controls}
                <div className="flex items-center gap-3 pl-1">
                  <button
                    type="button"
                    onClick={() => openListSpace('sale')}
                    className="text-sm font-medium text-[#334155] hover:text-[#1155CC] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Sell or request valuation
                  </button>
                  <span aria-hidden="true" className="text-[#0B1A30]/20">
                    ·
                  </span>
                  <Link
                    to="/explore?cadence=sale"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1155CC] hover:text-[#0B1A30] transition-colors whitespace-nowrap"
                  >
                    <span>All land &amp; homes</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
        renderCard={(listing, idx) => {
          const isSaved = savedIds.includes(listing.id);
          const href = `/listing/${listing.id}`;
          const urls = [listing.imageUrl, ...listing.secondaryImages];
          const price = formatListingPrice(listing.rate, listing.cadence);

          const plotMetrics = [
            listing.plotSizeLabel ?? (listing.areaSqFt ? `${listing.areaSqFt.toLocaleString('en-IN')} sq ft` : 'Surveyed Plot'),
            listing.roadAccess ? `Road: ${listing.roadAccess}` : `${listing.elevationFt.toLocaleString('en-IN')} ft`,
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
                  <span>
                    {listing.renovationPotential ? 'Renovation Potential' : 'Verified Docs'}
                  </span>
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
                      {listing.renovationPotential ? 'Heritage Home & Plot' : 'Residential Land'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{listing.locality}</span>
                  </p>

                  <h3 className="font-serif text-lg font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug line-clamp-1">
                    {listing.title}
                  </h3>

                  <div className="pt-0.5 flex items-baseline justify-between gap-3">
                    <p className="text-xs text-[#5A687A] tabular-nums truncate">
                      {plotMetrics}
                    </p>

                    <p className="font-mono text-sm sm:text-base font-semibold tabular-nums text-[#0B1A30] shrink-0">
                      {price.amount}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E6E1] flex items-center justify-between gap-2 text-xs">
                  <span className="text-xs text-[#1E4D3B] font-medium truncate">
                    {listing.docsStatus ?? 'Verified Docs · Site Survey'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1155CC] shrink-0">
                    <span>View dossier</span>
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
