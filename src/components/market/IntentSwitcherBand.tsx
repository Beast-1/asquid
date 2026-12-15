import { ArrowRight } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { isMonthlyListing, isSaleListing, isStayListing } from '../../lib/api';

interface IntentSwitcherBandProps {
  onJumpToSection: (sectionId: string) => void;
}

export function IntentSwitcherBand({ onJumpToSection }: IntentSwitcherBandProps) {
  const { properties, openListSpace } = useMarketplace();

  const staysCount = properties.filter(isStayListing).length;
  const monthlyCount = properties.filter(isMonthlyListing).length;
  const saleCount = properties.filter(isSaleListing).length;

  const pillars = [
    {
      num: '01',
      title: 'Curated Stays & Workations',
      subtitle: 'Boutique cottages, lodges & fiber-ready floors',
      meta: `${staysCount} verified stays`,
      onClick: () => onJumpToSection('curated-stays'),
    },
    {
      num: '02',
      title: 'Long-Term Rentals & PGs',
      subtitle: 'Verified student & professional rooms, flats',
      meta: `${monthlyCount} zero-brokerage options`,
      onClick: () => onJumpToSection('monthly-pgs'),
    },
    {
      num: '03',
      title: 'Land, Plots & Heritage Homes',
      subtitle: 'Residential plots & old homes for restoration',
      meta: `${saleCount} inspected properties`,
      onClick: () => onJumpToSection('plots-heritage'),
    },
    {
      num: '04',
      title: 'List With Azure Squid',
      subtitle: 'Owner onboarding for stays, PGs & land sales',
      meta: 'Direct WhatsApp verification',
      onClick: () => openListSpace('rental'),
    },
  ];

  return (
    <section
      id="intent-switcher"
      aria-label="Choose your property vertical"
      className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-4 sm:pb-6 scroll-mt-20"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {pillars.map((pillar) => (
          <button
            key={pillar.num}
            type="button"
            onClick={pillar.onClick}
            className="group text-left bg-[#FAFAF7]/90 backdrop-blur-md border border-[#E4E6E1] hover:border-[#0088FF]/55 rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="font-mono text-[11px] tabular-nums tracking-[0.14em] text-[#1155CC]">
                {pillar.num}
              </span>
              <span className="font-mono text-[11px] text-[#5A687A] truncate">
                {pillar.meta}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="font-serif text-base sm:text-[17px] font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug">
                {pillar.title}
              </h2>
              <p className="text-xs text-[#334155] leading-relaxed line-clamp-2">
                {pillar.subtitle}
              </p>
            </div>

            <div className="pt-2 border-t border-[#E4E6E1] flex items-center justify-between text-xs font-semibold text-[#1155CC]">
              <span>Explore section</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
