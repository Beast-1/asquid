import { useMarketplace } from '../../context/MarketplaceContext';

interface IntentSwitcherBandProps {
  onJumpToSection: (sectionId: string) => void;
}

export function IntentSwitcherBand({ onJumpToSection }: IntentSwitcherBandProps) {
  const { openListSpace } = useMarketplace();

  const pillars = [
    {
      num: '01',
      title: 'Curated Stays & Workations',
      subtitle: 'Boutique cottages, lodges & fiber-ready floors',
      onClick: () => onJumpToSection('curated-stays'),
    },
    {
      num: '02',
      title: 'Long-Term Rentals & PGs',
      subtitle: 'Zero-brokerage rooms & family flats',
      onClick: () => onJumpToSection('monthly-pgs'),
    },
    {
      num: '03',
      title: 'Land, Plots & Heritage Homes',
      subtitle: 'Inspected plots & restoration homes',
      onClick: () => onJumpToSection('plots-heritage'),
    },
    {
      num: '04',
      title: 'List With Azure Squid',
      subtitle: 'Direct owner onboarding for stays & land',
      onClick: () => openListSpace('rental'),
    },
  ];

  return (
    <section
      id="intent-switcher"
      aria-label="Choose your property vertical"
      className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-5 sm:pb-7 scroll-mt-20"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {pillars.map((pillar) => (
          <button
            key={pillar.num}
            type="button"
            onClick={pillar.onClick}
            className="group text-left bg-[#FAFAF7]/80 backdrop-blur-md border border-[#0B1A30]/10 hover:border-[#0088FF]/45 hover:bg-[#FAFAF7]/95 rounded-2xl px-4 py-4 sm:p-5 flex flex-col justify-start gap-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-18px_rgba(11,26,48,0.18)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            <span className="font-mono text-[11px] tabular-nums tracking-[0.16em] text-[#1155CC] font-medium">
              {pillar.num}
            </span>

            <div className="space-y-1">
              <h2 className="font-serif text-[15px] sm:text-base font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug">
                {pillar.title}
              </h2>
              <p className="text-xs text-[#5A687A] leading-relaxed">
                {pillar.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
