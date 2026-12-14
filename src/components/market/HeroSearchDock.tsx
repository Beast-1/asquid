import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import { addRecentSearch } from '../../lib/api';
import {
  SHORT_CATEGORY_LABELS,
  type PropertyCategory,
  type SikkimClusterId,
} from '../../types/property';

const CATEGORY_TABS: { key: PropertyCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All Spaces' },
  { key: 'homestay', label: 'Homestays & Lodges' },
  { key: 'workation', label: 'Workation Retreats' },
  { key: 'cottage', label: 'Cottages & Farmhouses' },
  { key: 'commercial', label: 'Commercial & Cafes' },
  { key: 'residential', label: 'Residential Rentals' },
];

const BUDGET_OPTIONS = [
  { key: 'any', label: 'Any Budget', cadence: 'all', min: null, max: null },
  { key: 'n-3k', label: 'Under ₹3,000 / night', cadence: 'night', min: null, max: 3000 },
  { key: 'n-5k', label: '₹3,000 – ₹4,500 / night', cadence: 'night', min: 3000, max: 4500 },
  { key: 'm-15k', label: 'Under ₹15,000 / mo', cadence: 'month', min: null, max: 15000 },
  { key: 'm-30k', label: '₹15,000 – ₹30,000 / mo', cadence: 'month', min: 15000, max: 30000 },
  { key: 'm-30p', label: '₹30,000+ / mo', cadence: 'month', min: 30000, max: null },
] as const;

export function HeroSearchDock() {
  const navigate = useNavigate();
  const { properties } = useMarketplace();
  const [category, setCategory] = useState<PropertyCategory | 'all'>('all');
  const [clusterId, setClusterId] = useState<SikkimClusterId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [budgetKey, setBudgetKey] = useState<string>('any');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedBudget =
    BUDGET_OPTIONS.find((b) => b.key === budgetKey) ?? BUDGET_OPTIONS[0];

  const localitySuggestions = useMemo(() => {
    const map = new Map<string, { count: number; clusterId: SikkimClusterId }>();
    properties
      .filter(
        (p) =>
          (category === 'all' || p.category === category) &&
          (clusterId === 'all' || p.clusterId === clusterId)
      )
      .forEach((p) => {
        const cur = map.get(p.locality);
        map.set(p.locality, {
          count: (cur?.count ?? 0) + 1,
          clusterId: p.clusterId,
        });
      });

    const needle = query.trim().toLowerCase();
    return [...map.entries()]
      .filter(([name]) => !needle || name.toLowerCase().includes(needle))
      .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
      .slice(0, 6);
  }, [properties, category, clusterId, query]);

  const matchCount = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (clusterId !== 'all' && p.clusterId !== clusterId) return false;
      if (selectedBudget.cadence !== 'all' && p.cadence !== selectedBudget.cadence) {
        return false;
      }
      if (selectedBudget.min != null && p.rate < selectedBudget.min) return false;
      if (selectedBudget.max != null && p.rate > selectedBudget.max) return false;
      if (needle) {
        const hay = [p.title, p.subtitle, p.locality, p.subLocality ?? '', p.host.name]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    }).length;
  }, [properties, category, clusterId, selectedBudget, query]);

  function executeSearch(overrideLocality?: string, overrideCluster?: SikkimClusterId) {
    const sp = new URLSearchParams();
    if (category !== 'all') sp.set('category', category);
    const activeCluster = overrideCluster ?? clusterId;
    if (activeCluster !== 'all') sp.set('cluster', activeCluster);

    if (overrideLocality) {
      sp.set('locality', overrideLocality);
    } else if (query.trim()) {
      const exactLocality = properties.find(
        (p) => p.locality.toLowerCase() === query.trim().toLowerCase()
      )?.locality;
      if (exactLocality) sp.set('locality', exactLocality);
      else sp.set('q', query.trim());
    }

    if (selectedBudget.cadence !== 'all') sp.set('cadence', selectedBudget.cadence);
    if (selectedBudget.min != null) sp.set('minRate', String(selectedBudget.min));
    if (selectedBudget.max != null) sp.set('maxRate', String(selectedBudget.max));

    const to = `/explore${sp.toString() ? `?${sp.toString()}` : ''}`;
    const labelBase =
      category === 'all' ? 'All spaces' : SHORT_CATEGORY_LABELS[category];
    const whereLabel = overrideLocality || query.trim() || 'Sikkim';
    addRecentSearch({ label: `${labelBase} in ${whereLabel}`, to });
    setSuggestOpen(false);
    navigate(to);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    executeSearch();
  }

  return (
    <div className="bg-[#FAFAF7]/98 backdrop-blur-xl text-[#0B1A30] rounded-2xl shadow-[0_26px_64px_rgba(6,16,30,0.34)] border border-[#0B1A30]/12">
      {/* Top 99acres-style Intent Tabs with Lusion gliding indicator */}
      <div
        role="tablist"
        aria-label="Property categories"
        className="px-3 sm:px-6 border-b border-[#0B1A30]/10 flex items-center gap-1 sm:gap-5 overflow-x-auto no-scrollbar"
      >
        {CATEGORY_TABS.map((t) => {
          const active = category === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(t.key)}
              className={`relative py-3.5 px-2.5 sm:px-1 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:text-[#0088FF] ${
                active
                  ? 'font-semibold text-[#0088FF]'
                  : 'font-medium text-[#0B1A30]/70 hover:text-[#0B1A30]'
              }`}
            >
              {t.label}
              {active && (
                <motion.span
                  layoutId="hero-search-tab-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#0088FF] rounded-t"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Search Input Row */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 grid grid-cols-2 lg:grid-cols-12 gap-2.5 lg:gap-0 items-stretch"
      >
        {/* Region Dropdown */}
        <div className="col-span-1 lg:col-span-3 relative flex items-center lg:border-r lg:border-[#0B1A30]/12 lg:pr-3">
          <select
            value={clusterId}
            onChange={(e) => setClusterId(e.target.value as SikkimClusterId | 'all')}
            aria-label="Choose Sikkim region"
            className="w-full min-h-[46px] appearance-none bg-[#F5F4EE] lg:bg-transparent px-3 py-2.5 pr-8 rounded-xl lg:rounded-none text-base sm:text-sm font-medium text-[#0B1A30] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] cursor-pointer truncate"
          >
            <option value="all">All Sikkim</option>
            {SIKKIM_CLUSTERS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#0B1A30]/55 absolute right-2.5 lg:right-5 pointer-events-none" />
        </div>

        {/* Budget Selector (paired side-by-side with Region on mobile) */}
        <div className="col-span-1 lg:col-span-2 lg:order-3 relative flex items-center lg:px-3">
          <select
            value={budgetKey}
            onChange={(e) => setBudgetKey(e.target.value)}
            aria-label="Select budget range"
            className="w-full min-h-[46px] appearance-none bg-[#F5F4EE] lg:bg-transparent px-3 py-2.5 pr-8 rounded-xl lg:rounded-none text-base sm:text-sm font-medium text-[#0B1A30] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] cursor-pointer truncate"
          >
            {BUDGET_OPTIONS.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#0B1A30]/55 absolute right-2.5 lg:right-3 pointer-events-none" />
        </div>

        {/* Locality / Keyword Input + Live Suggest */}
        <div className="col-span-2 lg:col-span-5 lg:order-2 relative flex items-center bg-[#F5F4EE] lg:bg-transparent rounded-xl lg:rounded-none lg:border-r lg:border-[#0B1A30]/12 lg:px-3">
          <Search className="w-4 h-4 text-[#0088FF] ml-3.5 lg:ml-1 shrink-0 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setSuggestOpen(true)}
            onBlur={() => setTimeout(() => setSuggestOpen(false), 160)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSuggestOpen(false);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setSuggestOpen(true);
            }}
            placeholder='Search "MG Marg", "Pelling", or host...'
            aria-label="Search Sikkim locality, landmark, or property"
            className="w-full min-h-[46px] px-3 py-2.5 text-base sm:text-sm bg-transparent text-[#0B1A30] placeholder:text-[#0B1A30]/45 focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#0B1A30]/50 hover:text-[#0B1A30] hover:bg-[#0B1A30]/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {suggestOpen && localitySuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-xl shadow-xl z-30 py-2">
              <div className="px-3.5 py-1.5 text-[11px] font-semibold text-[#0B1A30]/55">
                {query.trim() ? 'Matching Sikkim localities' : 'Popular Sikkim localities'}
              </div>
              <ul>
                {localitySuggestions.map(([name, meta]) => (
                  <li key={name}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        executeSearch(name, meta.clusterId);
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm hover:bg-[#F5F4EE] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[#0B1A30]">
                        <MapPin className="w-3.5 h-3.5 text-[#0088FF] shrink-0" />
                        {name}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#0B1A30]/55">
                        {meta.count} {meta.count === 1 ? 'space' : 'spaces'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Search CTA */}
        <div className="col-span-2 lg:col-span-2 lg:order-4 flex items-center lg:pl-2">
          <button
            type="submit"
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#0088FF] hover:bg-[#0070D6] active:scale-[0.99] text-white text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            <span>Search</span>
            <span className="font-mono text-xs tabular-nums text-white/85">
              ({matchCount})
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
