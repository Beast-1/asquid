import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Heart, ShieldCheck } from 'lucide-react';
import { PhotoCarousel } from './PhotoCarousel';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR } from '../../lib/api';
import { SHORT_CATEGORY_LABELS, type PropertyListing } from '../../types/property';

interface ListingBlockProps {
  listing: PropertyListing;
  eager?: boolean;
  layout?: 'grid' | 'row';
}

/**
 * Clean marketplace listing preview card.
 * Intentionally keeps only essential scannable highlights (photo, category,
 * location, price, title, 3 key specs, host name); complete descriptions,
 * deposits, house rules, amenities, and booking open on click in ListingDetail.
 */
export function ListingBlock({
  listing,
  eager = false,
  layout = 'grid',
}: ListingBlockProps) {
  const { savedIds, toggleSaved } = useMarketplace();

  const isSaved = savedIds.includes(listing.id);
  const href = `/listing/${listing.id}`;
  const urls = [listing.imageUrl, ...listing.secondaryImages];
  const isCertified = listing.trustBadges.includes('Azure Squid Certified');

  const keySpecs = [
    listing.bedrooms ? `${listing.bedrooms} BHK` : listing.areaSqFt ? `${listing.areaSqFt} sq ft` : SHORT_CATEGORY_LABELS[listing.category],
    `${listing.elevationFt.toLocaleString('en-IN')} ft`,
    listing.fiberSpeedMbps
      ? `${listing.fiberSpeedMbps} Mbps Fiber`
      : listing.minimumStay.split('·')[0].trim(),
  ].join(' · ');

  if (layout === 'row') {
    return (
      <motion.article
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="group bg-[#FAFAF7] border border-[#0B1A30]/12 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-shadow duration-200 hover:shadow-lg hover:border-[#0088FF]/40"
      >
        <div className="md:col-span-5 relative bg-[#0B1A30]">
          <PhotoCarousel
            urls={urls}
            alt={listing.title}
            to={href}
            eager={eager}
            aspectClass="aspect-[16/10] md:h-full md:aspect-auto md:min-h-[210px]"
          />

          <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0B1A30]/82 backdrop-blur-sm text-[#FAFAF7] text-[10px] font-medium pointer-events-none">
            <ShieldCheck className="w-3 h-3 text-[#00D2FF]" />
            <span>{isCertified ? 'Azure Squid Certified' : 'Verified Host'}</span>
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

        <Link
          to={href}
          className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xs text-[#0B1A30]/70 truncate">
                <span className="font-semibold text-[#0088FF]">
                  {SHORT_CATEGORY_LABELS[listing.category]}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{listing.locality}</span>
              </p>

              <p className="font-mono text-lg font-semibold tabular-nums text-[#0B1A30] shrink-0">
                {formatINR(listing.rate)}
                <span className="font-sans text-xs font-normal text-[#0B1A30]/60">
                  {' '}
                  / {listing.cadence === 'night' ? 'night' : 'mo'}
                </span>
              </p>
            </div>

            <h3 className="font-serif text-xl font-semibold text-[#0B1A30] group-hover:text-[#0088FF] transition-colors leading-snug line-clamp-1">
              {listing.title}
            </h3>

            <p className="text-xs sm:text-sm text-[#0B1A30]/70 line-clamp-1">
              {listing.subtitle}
            </p>

            <p className="pt-1 text-xs font-mono tabular-nums text-[#0B1A30]/75 truncate">
              {keySpecs}
            </p>
          </div>

          <div className="pt-3 border-t border-[#0B1A30]/10 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1E4D3B] truncate">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{listing.host.headline}</span>
            </span>

            <span className="inline-flex items-center gap-1 font-semibold text-[#0088FF] whitespace-nowrap shrink-0">
              <span>View full details</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </motion.article>
    );
  }

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className="group bg-[#FAFAF7] border border-[#0B1A30]/12 rounded-2xl overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-lg hover:border-[#0088FF]/40"
    >
      <div className="relative bg-[#0B1A30]">
        <PhotoCarousel
          urls={urls}
          alt={listing.title}
          to={href}
          eager={eager}
          aspectClass="aspect-[16/10]"
        />

        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0B1A30]/82 backdrop-blur-sm text-[#FAFAF7] text-[10px] font-medium pointer-events-none">
          <ShieldCheck className="w-3 h-3 text-[#00D2FF]" />
          <span>{isCertified ? 'Azure Squid Certified' : 'Verified Host'}</span>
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
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs text-[#0B1A30]/70 truncate">
              <span className="font-semibold text-[#0088FF]">
                {SHORT_CATEGORY_LABELS[listing.category]}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{listing.locality}</span>
            </p>

            <p className="font-mono text-base font-semibold tabular-nums text-[#0B1A30] shrink-0">
              {formatINR(listing.rate)}
              <span className="font-sans text-[11px] font-normal text-[#0B1A30]/60">
                /{listing.cadence === 'night' ? 'night' : 'mo'}
              </span>
            </p>
          </div>

          <h3 className="font-serif text-lg font-semibold text-[#0B1A30] group-hover:text-[#0088FF] transition-colors leading-snug line-clamp-1">
            {listing.title}
          </h3>

          <p className="text-xs font-mono tabular-nums text-[#0B1A30]/65 truncate">
            {keySpecs}
          </p>
        </div>

        <div className="pt-3 border-t border-[#0B1A30]/10 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#1E4D3B] font-medium truncate">
            {listing.host.headline}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0088FF] shrink-0">
            <span>View details</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
