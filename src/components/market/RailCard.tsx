import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Heart, Mountain, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { CLUSTER_MAP } from '../../data/sikkimLocations';
import { formatListingPrice } from '../../lib/api';
import { SHORT_CATEGORY_LABELS, type PropertyListing } from '../../types/property';

interface RailCardProps {
  listing: PropertyListing;
}

export function RailCard({ listing }: RailCardProps) {
  const { savedIds, toggleSaved } = useMarketplace();
  const [imgFailed, setImgFailed] = useState(false);

  const isSaved = savedIds.includes(listing.id);
  const isCertified = listing.trustBadges.includes('Azure Squid Certified');
  const clusterName = CLUSTER_MAP[listing.clusterId]?.name ?? 'Sikkim';
  const price = formatListingPrice(listing.rate, listing.cadence);

  const quickSpecs =
    listing.cadence === 'sale'
      ? [
          listing.plotSizeLabel ?? `${listing.areaSqFt ?? 2400} sq ft`,
          listing.roadAccess ?? `${listing.elevationFt.toLocaleString('en-IN')} ft`,
        ].join(' · ')
      : [
          listing.bedrooms ? `${listing.bedrooms} BHK` : SHORT_CATEGORY_LABELS[listing.category],
          `${listing.elevationFt.toLocaleString('en-IN')} ft`,
          listing.fiberSpeedMbps
            ? `${listing.fiberSpeedMbps} Mbps Fiber`
            : listing.distanceTag ?? listing.minimumStay.split('·')[0].trim(),
        ].join(' · ');

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className="group w-[82vw] max-w-[330px] shrink-0 snap-start bg-[#FAFAF7] border border-[#0B1A30]/12 rounded-2xl overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-lg hover:border-[#0088FF]/40"
    >
      <div className="relative aspect-[16/10] bg-[#0B1A30] overflow-hidden">
        <Link to={`/listing/${listing.id}`} className="block w-full h-full">
          {!imgFailed ? (
            <img
              src={listing.imageUrl}
              alt={`${listing.title} in ${listing.locality}`}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B1A30] to-[#1E4D3B] flex flex-col items-center justify-center p-4 text-center">
              <Mountain className="w-6 h-6 text-[#00D2FF] mb-1" />
              <span className="font-serif text-xs text-[#FAFAF7]">{listing.locality}</span>
            </div>
          )}
        </Link>

        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0B1A30]/82 backdrop-blur-sm text-[#FAFAF7] text-[10px] font-medium pointer-events-none">
          <ShieldCheck className="w-3 h-3 text-[#00D2FF]" />
          {isCertified ? 'Azure Squid Certified' : 'Verified Host'}
        </span>

        <button
          type="button"
          onClick={() => toggleSaved(listing.id)}
          aria-label={isSaved ? `Remove ${listing.title} from shortlist` : `Save ${listing.title} to shortlist`}
          aria-pressed={isSaved}
          className={`absolute top-2.5 right-2.5 w-11 h-11 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#B4532A] text-white'
              : 'bg-[#FAFAF7]/92 text-[#0B1A30] hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <Link
        to={`/listing/${listing.id}`}
        className="p-5 flex-1 flex flex-col justify-between gap-3"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#334155] leading-snug">
            <span className="text-[#1155CC] font-semibold">{listing.locality}</span>
            <span aria-hidden="true"> · </span>
            <span>{clusterName}</span>
          </p>

          <h3 className="font-serif text-[17px] font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug line-clamp-1">
            {listing.title}
          </h3>

          <div className="pt-0.5 flex items-baseline justify-between gap-3">
            <p className="text-xs font-mono tabular-nums text-[#5A687A] truncate">
              {quickSpecs}
            </p>
            <p className="font-mono text-sm font-semibold tabular-nums text-[#0B1A30] shrink-0">
              {price.amount}
              {price.unit && (
                <span className="font-sans text-[11px] font-normal text-[#5A687A]">
                  {price.unit}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#0B1A30]/8 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#1E4D3B] font-medium truncate">
            {listing.host.headline}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0088FF] shrink-0">
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
