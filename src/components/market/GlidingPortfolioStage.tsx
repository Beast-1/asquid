import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlidingDeckStage } from './GlidingDeckStage';
import { ListingBlock } from './ListingBlock';
import type { PropertyListing } from '../../types/property';

import { isStayListing } from '../../lib/api';

export type PortfolioFilterKey =
  | 'all'
  | 'homestay'
  | 'workation'
  | 'cottage'
  | 'gangtok'
  | 'pelling';

interface GlidingPortfolioStageProps {
  properties: PropertyListing[];
}

export function GlidingPortfolioStage({ properties }: GlidingPortfolioStageProps) {
  const [activeFilter, setActiveFilter] = useState<PortfolioFilterKey>('all');

  const staysPortfolio = useMemo(
    () => properties.filter(isStayListing),
    [properties]
  );

  const filterTabs: { key: PortfolioFilterKey; label: string; count?: number }[] = useMemo(
    () => [
      { key: 'all', label: 'All', count: staysPortfolio.length },
      { key: 'homestay', label: 'Homestays & Lodges' },
      { key: 'workation', label: 'Workation Retreats' },
      { key: 'cottage', label: 'Cottages & Cabins' },
      { key: 'gangtok', label: 'Gangtok' },
      { key: 'pelling', label: 'Pelling' },
    ],
    [staysPortfolio.length]
  );

  const filteredPortfolio = useMemo(() => {
    switch (activeFilter) {
      case 'homestay':
        return staysPortfolio.filter((p) => p.category === 'homestay');
      case 'workation':
        return staysPortfolio.filter((p) => p.category === 'workation');
      case 'cottage':
        return staysPortfolio.filter((p) => p.category === 'cottage');
      case 'gangtok':
        return staysPortfolio.filter((p) => p.locality.toLowerCase().includes('gangtok'));
      case 'pelling':
        return staysPortfolio.filter((p) => p.locality.toLowerCase().includes('pelling'));
      default:
        return staysPortfolio;
    }
  }, [staysPortfolio, activeFilter]);

  return (
    <div id="curated-stays" className="scroll-mt-20">
      <GlidingDeckStage
        items={filteredPortfolio}
        getKey={(item) => item.id}
        resetKey={activeFilter}
        visibleDesktop={3}
        visibleTablet={2}
        stepVh={34}
        deckMinHeightClass="min-h-[404px] sm:min-h-[416px]"
        sectionClassName="z-20 bg-transparent pt-2 sm:pt-4 pb-8"
        ariaLabelledBy="curated-portfolio-heading"
        cardAriaNoun="curated card"
        renderHeader={(controls) => (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 sm:pb-4">
            <div>
              <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC] mb-1">
                Curated Stays &amp; Workations
              </p>
              <h2
                id="curated-portfolio-heading"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30]"
              >
                Handpicked Sikkim stays &amp; workation suites
              </h2>
            </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            {controls}
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1155CC] hover:text-[#0B1A30] whitespace-nowrap"
            >
              <span>Open full index</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
      renderAboveDeck={
        <div
          role="tablist"
          aria-label="Filter curated spaces"
          className="flex items-center gap-5 sm:gap-6 border-b border-[#E4E6E1] mb-5 sm:mb-7 overflow-x-auto no-scrollbar"
        >
          {filterTabs.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.key)}
                className={`relative min-h-[42px] py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'font-semibold text-[#0B1A30]'
                    : 'font-medium text-[#5A687A] hover:text-[#1155CC]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-[#1155CC]' : 'text-[#5A687A]'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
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
      renderCard={(listing, idx) => (
        <ListingBlock listing={listing} eager={idx < 3} layout="grid" />
      )}
    />
    </div>
  );
}
