import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, MapPin, Search } from 'lucide-react';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { addRecentSearch, getRecentSearches, type RecentSearch } from '../../lib/api';

export function SearchOverlay() {
  const navigate = useNavigate();
  const { searchOpen, setSearchOpen, properties } = useMarketplace();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    setRecent(getRecentSearches());
    setTimeout(() => inputRef.current?.focus(), 40);
  }, [searchOpen]);

  const localityCounts = useMemo(() => {
    const map = new Map<string, number>();
    properties.forEach((p) => {
      map.set(p.locality, (map.get(p.locality) ?? 0) + 1);
    });
    const needle = query.trim().toLowerCase();
    return [...map.entries()]
      .filter(([name]) => !needle || name.toLowerCase().includes(needle))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8);
  }, [properties, query]);

  function goPlace(place?: string) {
    const targetQuery = (place ?? query).trim();
    const sp = new URLSearchParams();
    if (targetQuery) {
      if (place) sp.set('locality', place);
      else sp.set('q', targetQuery);
    }
    const to = `/explore${sp.toString() ? `?${sp.toString()}` : ''}`;
    if (targetQuery) {
      addRecentSearch({ label: `Spaces in ${targetQuery}`, to });
    }
    setSearchOpen(false);
    navigate(to);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    goPlace();
  }

  return (
    <Sheet
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title="Search Sikkim & Darjeeling"
      tall
    >
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#0B1A30]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Gangtok MG Marg, Pelling, Lachung, fiber..."
              aria-label="Search by locality or keyword"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F5F4EE] border border-[#0B1A30]/15 rounded-lg text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>

        {recent.length > 0 && !query.trim() && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#0B1A30]/65">Recent searches</h3>
            <ul className="divide-y divide-[#0B1A30]/10">
              {recent.map((r) => (
                <li key={r.to}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(r.to);
                    }}
                    className="w-full py-2.5 px-2 flex items-center gap-2.5 text-sm text-[#0B1A30] hover:bg-[#F5F4EE] rounded-lg text-left cursor-pointer"
                  >
                    <Clock className="w-4 h-4 text-[#0088FF] shrink-0" />
                    <span className="truncate">{r.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#0B1A30]/65">
            {query.trim() ? 'Matching localities' : 'Popular Sikkim localities'}
          </h3>
          {localityCounts.length > 0 ? (
            <ul className="divide-y divide-[#0B1A30]/10">
              {localityCounts.map(([name, count]) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => goPlace(name)}
                    className="w-full py-2.5 px-2 flex items-center justify-between gap-3 text-sm text-[#0B1A30] hover:bg-[#F5F4EE] rounded-lg text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 font-medium">
                      <MapPin className="w-4 h-4 text-[#0088FF] shrink-0" />
                      {name}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#0B1A30]/55">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#0B1A30]/65 py-4">
              No exact locality match for &ldquo;{query.trim()}&rdquo;. Tap Search to browse all keywords.
            </p>
          )}
        </section>
      </div>
    </Sheet>
  );
}
