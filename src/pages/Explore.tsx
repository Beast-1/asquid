import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Info, LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { FilterPanel, type FilterSection } from '../components/market/FilterPanel';
import { ListingBlock } from '../components/market/ListingBlock';
import { Sheet } from '../components/market/Sheet';
import { ClipReveal } from '../components/motion/LusionPrimitives';
import { SeoHead } from '../components/SeoHead';
import { useMarketplace } from '../context/MarketplaceContext';
import { CLUSTER_MAP } from '../data/sikkimLocations';
import { formatINR } from '../lib/api';
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  activeFilterCount,
  applyClientFilters,
  filtersFromSearchParams,
  searchParamsFromFilters,
} from '../lib/filters';
import {
  CATEGORY_LABELS,
  SHORT_CATEGORY_LABELS,
  type FilterState,
  type SortOption,
} from '../types/property';

const PAGE_SIZE = 8;

type OpenSheet = null | 'filters' | 'sort' | 'budget';

export function Explore() {
  const [sp, setSp] = useSearchParams();
  const { properties, loading, setListSpaceOpen } = useMarketplace();
  const filters = useMemo(() => filtersFromSearchParams(sp), [sp]);
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [draft, setDraft] = useState<FilterState>(filters);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<'grid' | 'row'>('grid');

  const results = useMemo(
    () => applyClientFilters(properties, filters),
    [properties, filters]
  );

  const activeCount = activeFilterCount(filters);
  const activeCluster =
    filters.clusterId !== 'all' ? CLUSTER_MAP[filters.clusterId] : null;

  const applyFilters = (next: FilterState) => {
    setVisibleCount(PAGE_SIZE);
    setSp(searchParamsFromFilters(next), { replace: true });
  };

  const updateFilters = (patch: Partial<FilterState>) => {
    applyFilters({ ...filters, ...patch });
  };

  const resetAll = () => {
    setVisibleCount(PAGE_SIZE);
    setSp({}, { replace: true });
  };

  const launchSheet = (which: Exclude<OpenSheet, null>) => {
    setDraft(filters);
    setOpenSheet(which);
  };

  const commitDraft = () => {
    applyFilters(draft);
    setOpenSheet(null);
  };

  const appliedChips: { label: string; onClear: () => void }[] = [];
  if (filters.vertical !== 'all') {
    appliedChips.push({
      label:
        filters.vertical === 'stays'
          ? 'Stays & Workations'
          : filters.vertical === 'monthly'
          ? 'PGs & Monthly Rentals'
          : 'Plots & Heritage Homes',
      onClear: () => updateFilters({ vertical: 'all' }),
    });
  }
  if (filters.category !== 'all') {
    appliedChips.push({
      label: SHORT_CATEGORY_LABELS[filters.category],
      onClear: () => updateFilters({ category: 'all' }),
    });
  }
  if (filters.clusterId !== 'all') {
    appliedChips.push({
      label: CLUSTER_MAP[filters.clusterId]?.name ?? filters.clusterId,
      onClear: () => updateFilters({ clusterId: 'all', locality: 'all' }),
    });
  }
  if (filters.locality !== 'all') {
    appliedChips.push({
      label: filters.locality,
      onClear: () => updateFilters({ locality: 'all' }),
    });
  }
  if (filters.cadence !== 'all') {
    appliedChips.push({
      label:
        filters.cadence === 'night'
          ? 'Nightly stay'
          : filters.cadence === 'sale'
          ? 'Plots & Homes for Sale'
          : 'Monthly lease / PG',
      onClear: () => updateFilters({ cadence: 'all' }),
    });
  }
  if (filters.minRate != null || filters.maxRate != null) {
    const budgetText =
      filters.minRate != null && filters.maxRate != null
        ? `${formatINR(filters.minRate)} – ${formatINR(filters.maxRate)}`
        : filters.minRate != null
        ? `From ${formatINR(filters.minRate)}`
        : `Up to ${formatINR(filters.maxRate!)}`;
    appliedChips.push({
      label: budgetText,
      onClear: () => updateFilters({ minRate: null, maxRate: null }),
    });
  }
  if (filters.bedrooms) {
    appliedChips.push({
      label: filters.bedrooms === '3' ? '3+ BHK' : `${filters.bedrooms} BHK`,
      onClear: () => updateFilters({ bedrooms: '' }),
    });
  }
  if (filters.certifiedOnly) {
    appliedChips.push({
      label: 'Azure Squid Certified',
      onClear: () => updateFilters({ certifiedOnly: false }),
    });
  }
  filters.amenities.forEach((amenity) => {
    appliedChips.push({
      label: amenity,
      onClear: () =>
        updateFilters({
          amenities: filters.amenities.filter((a) => a !== amenity),
        }),
    });
  });
  if (filters.search.trim()) {
    appliedChips.push({
      label: `"${filters.search.trim()}"`,
      onClear: () => updateFilters({ search: '' }),
    });
  }

  const headingNoun =
    filters.category !== 'all'
      ? CATEGORY_LABELS[filters.category]
      : filters.vertical === 'stays'
      ? 'Stays & Workations'
      : filters.vertical === 'monthly'
      ? 'PGs & Monthly Rentals'
      : filters.vertical === 'sale'
      ? 'Plots & Heritage Homes'
      : 'Mountain Stays & Spaces';

  const headingWhere =
    filters.locality !== 'all'
      ? `in ${filters.locality}`
      : activeCluster
      ? `in ${activeCluster.name}`
      : 'across Sikkim & Darjeeling';

  const shown = results.slice(0, visibleCount);
  const sheetSections: FilterSection[] =
    openSheet === 'budget'
      ? ['cadence', 'budget']
      : ['budget', 'category', 'region', 'cadence', 'beds', 'amenities', 'flags'];

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://azure-squid-properties.azure-squid-properties.workers.dev';
  const seoTitle = `${headingNoun} ${headingWhere} | Azure Squid Properties`.slice(0, 68);
  const seoDesc = `Explore ${results.length} verified ${headingNoun.toLowerCase()} ${headingWhere}. Direct owner pricing, transparent deposits, and Sikkim permit guidance.`;

  return (
    <main className="min-h-screen bg-[#FAFAF7] pb-24 md:pb-16">
      <SeoHead
        title={seoTitle}
        description={seoDesc}
        canonicalPath="/explore"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${headingNoun} ${headingWhere}`,
          description: seoDesc,
          url: `${origin}/explore`,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: results.length,
            itemListElement: shown.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${origin}/listing/${p.id}`,
              name: p.title,
            })),
          },
        }}
      />
      {/* Mobile thumb-friendly quick-filter strip (non-sticky so fixed chrome stays <= 15%) */}
      <div className="lg:hidden bg-[#FAFAF7] border-b border-[#0B1A30]/10 px-4 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => launchSheet('filters')}
          className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
            activeCount > 0
              ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
              : 'bg-[#F3F2EC] text-[#0B1A30] border-[#0B1A30]/15'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filters{activeCount > 0 ? ` (${activeCount})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => launchSheet('sort')}
          className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#F3F2EC] text-[#0B1A30] border border-[#0B1A30]/15 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{SORT_OPTIONS.find((s) => s.value === filters.sort)?.label ?? 'Sort'}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => launchSheet('budget')}
          className={`min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
            filters.minRate != null || filters.maxRate != null || filters.cadence !== 'all'
              ? 'bg-[#0088FF] text-white border-[#0088FF]'
              : 'bg-[#F3F2EC] text-[#0B1A30] border-[#0B1A30]/15'
          }`}
        >
          <span>Budget &amp; Stay</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => updateFilters({ certifiedOnly: !filters.certifiedOnly })}
          aria-pressed={filters.certifiedOnly}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
            filters.certifiedOnly
              ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
              : 'bg-[#F3F2EC] text-[#0B1A30] border-[#0B1A30]/15'
          }`}
        >
          Certified
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop independently scrolling sticky side filter rail */}
          <aside className="hidden lg:flex lg:flex-col lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-6.5rem)] bg-[#F3F2EC] border border-[#E4E6E1] rounded-xl overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-[#E4E6E1] bg-[#F3F2EC]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#0088FF]" />
                <h2 className="font-serif text-lg font-semibold text-[#0B1A30]">Filters</h2>
              </div>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-semibold text-[#1155CC] hover:text-[#0B1A30] cursor-pointer"
                >
                  Clear all ({activeCount})
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 panel-scrollbar">
              <FilterPanel value={filters} onChange={updateFilters} />
            </div>
          </aside>

          {/* Main Results Column */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E4E6E1]">
              <div className="space-y-1">
                <nav aria-label="Breadcrumb" className="text-xs text-[#5A687A] flex items-center gap-1.5">
                  <Link to="/" className="hover:text-[#1155CC]">
                    Home
                  </Link>
                  <span>/</span>
                  <span>Sikkim &amp; Darjeeling</span>
                  {activeCluster && (
                    <>
                      <span>/</span>
                      <span className="text-[#0B1A30] font-medium">{activeCluster.name}</span>
                    </>
                  )}
                </nav>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30]">
                  {loading
                    ? 'Loading Sikkim properties...'
                    : `${results.length} ${headingNoun} ${headingWhere}`}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#0B1A30]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={filters.search}
                    onChange={(e) => updateFilters({ search: e.target.value })}
                    placeholder="Filter town or host..."
                    aria-label="Filter results by keyword"
                    className="w-full sm:w-52 min-h-[44px] sm:min-h-0 pl-9 pr-3 py-2 text-base sm:text-xs bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-xl sm:rounded-lg text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <select
                  value={filters.sort}
                  onChange={(e) => updateFilters({ sort: e.target.value as SortOption })}
                  aria-label="Sort results"
                  className="hidden sm:block px-3 py-2 text-xs font-medium bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg text-[#0B1A30] cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div
                  role="group"
                  aria-label="Card layout"
                  className="hidden md:flex items-center p-0.5 bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#0B1A30] text-white'
                        : 'text-[#0B1A30]/60 hover:text-[#0B1A30]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('row')}
                    aria-label="List view"
                    aria-pressed={viewMode === 'row'}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'row'
                        ? 'bg-[#0B1A30] text-white'
                        : 'text-[#0B1A30]/60 hover:text-[#0B1A30]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Applied Filters Summary Bar */}
            {appliedChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#0B1A30]/60 font-medium">Applied:</span>
                {appliedChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F3F2EC] border border-[#0B1A30]/15 text-[#0B1A30] hover:border-[#0088FF] cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3 h-3 text-[#0B1A30]/55" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-semibold text-[#1155CC] hover:text-[#0B1A30] ml-1 cursor-pointer"
                >
                  Reset all
                </button>
              </div>
            )}

            {activeCluster?.permitRequired && activeCluster.permitSummary && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/12 text-xs text-[#0B1A30]/85 leading-relaxed">
                <Info className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0B1A30]">North Sikkim Permit Note: </strong>
                  {activeCluster.permitSummary}
                </div>
              </div>
            )}

            {results.length > 0 ? (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                    : 'space-y-5'
                }
              >
                {shown.map((listing, index) => (
                  <ClipReveal key={listing.id} delay={(index % 2) * 0.05}>
                    <ListingBlock
                      listing={listing}
                      layout={viewMode}
                      eager={index < 2}
                    />
                  </ClipReveal>
                ))}
              </div>
            ) : (
              <div className="bg-[#F3F2EC] border border-[#0B1A30]/12 rounded-xl p-10 text-center space-y-3">
                <h2 className="font-serif text-xl font-semibold text-[#0B1A30]">
                  No spaces match those exact mountain filters yet
                </h2>
                <p className="text-sm text-[#0B1A30]/70 max-w-md mx-auto">
                  Try clearing a filter, switching valleys, or posting what you need on the Demand Board so Sikkim hosts can message you on WhatsApp.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetAll}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0088FF] hover:bg-[#0070D6] rounded-lg cursor-pointer"
                  >
                    Clear all filters
                  </button>
                  <Link
                    to="/demands"
                    className="px-4 py-2 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg"
                  >
                    Post on Demand Board
                  </Link>
                  <button
                    type="button"
                    onClick={() => setListSpaceOpen(true)}
                    className="px-4 py-2 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg cursor-pointer"
                  >
                    List your space
                  </button>
                </div>
              </div>
            )}

            {results.length > visibleCount && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
                  className="px-5 py-2.5 text-sm font-semibold text-[#0B1A30] bg-[#F3F2EC] border border-[#0B1A30]/15 hover:border-[#0088FF] rounded-lg transition-colors cursor-pointer"
                >
                  Show {Math.min(PAGE_SIZE, results.length - visibleCount)} more of{' '}
                  {results.length - visibleCount} remaining
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter & Budget Sheets */}
      <Sheet
        open={openSheet === 'filters' || openSheet === 'budget'}
        onClose={() => setOpenSheet(null)}
        title={openSheet === 'budget' ? 'Budget & Stay Cadence' : 'Filters'}
        tall={openSheet === 'filters'}
        footer={
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_FILTERS)}
              className="px-4 py-2 text-xs font-semibold text-[#0B1A30]/75 hover:text-[#0B1A30] cursor-pointer"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={commitDraft}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg cursor-pointer"
            >
              Show results
            </button>
          </div>
        }
      >
        <FilterPanel
          value={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          sections={sheetSections}
        />
      </Sheet>

      {/* Mobile Sort Sheet */}
      <Sheet
        open={openSheet === 'sort'}
        onClose={() => setOpenSheet(null)}
        title="Sort Sikkim listings"
      >
        <ul className="divide-y divide-[#0B1A30]/10">
          {SORT_OPTIONS.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => {
                  updateFilters({ sort: opt.value });
                  setOpenSheet(null);
                }}
                className={`w-full py-3.5 px-3 text-left text-sm font-medium rounded-lg flex items-center justify-between cursor-pointer ${
                  filters.sort === opt.value
                    ? 'bg-[#0088FF]/10 text-[#0B1A30] font-semibold'
                    : 'text-[#0B1A30]/80 hover:bg-[#F3F2EC]'
                }`}
              >
                <span>{opt.label}</span>
                {filters.sort === opt.value && (
                  <span className="text-xs font-mono text-[#0088FF]">Active</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </main>
  );
}
