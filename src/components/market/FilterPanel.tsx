import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import {
  MONTHLY_BUDGET_PRESETS,
  NIGHTLY_BUDGET_PRESETS,
  SALE_BUDGET_PRESETS,
} from '../../lib/filters';
import {
  ALL_HIMALAYAN_AMENITIES,
  SHORT_CATEGORY_LABELS,
  type FilterState,
  type HimalayanAmenity,
  type PropertyCategory,
  type RateCadence,
  type SikkimClusterId,
} from '../../types/property';

export type FilterSection =
  | 'category'
  | 'region'
  | 'cadence'
  | 'budget'
  | 'beds'
  | 'amenities'
  | 'flags';

interface FilterPanelProps {
  value: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  sections?: FilterSection[];
}

const ALL_SECTIONS: FilterSection[] = [
  'category',
  'region',
  'cadence',
  'budget',
  'beds',
  'amenities',
  'flags',
];

const CATEGORIES: (PropertyCategory | 'all')[] = [
  'all',
  'homestay',
  'workation',
  'cottage',
  'pg',
  'residential',
  'plot',
  'commercial',
];

function AccordionGroup({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div role="group" aria-labelledby={id} className="py-3.5 border-b border-[#0B1A30]/10 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <h3 id={id} className="text-xs font-semibold text-[#0B1A30]">
          {title}
        </h3>
        <ChevronDown
          className={`w-4 h-4 text-[#0B1A30]/55 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function FilterPanel({
  value,
  onChange,
  sections = ALL_SECTIONS,
}: FilterPanelProps) {
  const activeCluster =
    value.clusterId === 'all'
      ? null
      : SIKKIM_CLUSTERS.find((c) => c.id === value.clusterId) ?? null;

  const presets =
    value.cadence === 'night'
      ? NIGHTLY_BUDGET_PRESETS
      : value.cadence === 'sale'
      ? SALE_BUDGET_PRESETS
      : MONTHLY_BUDGET_PRESETS;

  const toggleAmenity = (amenity: HimalayanAmenity) => {
    const exists = value.amenities.includes(amenity);
    onChange({
      amenities: exists
        ? value.amenities.filter((a) => a !== amenity)
        : [...value.amenities, amenity],
    });
  };

  return (
    <div>
      {sections.includes('budget') && (
        <AccordionGroup title="Budget (₹)">
          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <label className="block">
              <span className="text-[11px] text-[#0B1A30]/60 block mb-1">Min ₹</span>
              <input
                type="number"
                min={0}
                placeholder="Any"
                value={value.minRate ?? ''}
                onChange={(e) =>
                  onChange({ minRate: e.target.value ? Number(e.target.value) : null })
                }
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs font-mono tabular-nums bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#0B1A30]/60 block mb-1">Max ₹</span>
              <input
                type="number"
                min={0}
                placeholder="Any"
                value={value.maxRate ?? ''}
                onChange={(e) =>
                  onChange({ maxRate: e.target.value ? Number(e.target.value) : null })
                }
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs font-mono tabular-nums bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = value.minRate === p.min && value.maxRate === p.max;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    onChange({
                      minRate: active ? null : p.min,
                      maxRate: active ? null : p.max,
                    })
                  }
                  className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                    active
                      ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                      : 'bg-[#FAFAF7] text-[#0B1A30]/80 border-[#0B1A30]/15 hover:border-[#0088FF]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </AccordionGroup>
      )}

      {sections.includes('category') && (
        <AccordionGroup title="Property Type">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = value.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ category: cat })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0088FF] text-white border-[#0088FF]'
                      : 'bg-[#FAFAF7] text-[#0B1A30]/80 border-[#0B1A30]/15 hover:border-[#0088FF]/60'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : SHORT_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </AccordionGroup>
      )}

      {sections.includes('region') && (
        <AccordionGroup title="Sikkim Region & Locality">
          <div className="space-y-2.5">
            <select
              value={value.clusterId}
              onChange={(e) =>
                onChange({
                  clusterId: e.target.value as SikkimClusterId | 'all',
                  locality: 'all',
                })
              }
              aria-label="Select Sikkim regional cluster"
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-xs bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
            >
              <option value="all">All 5 Regions (Sikkim &amp; Foothills)</option>
              {SIKKIM_CLUSTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.elevationRange})
                </option>
              ))}
            </select>

            {activeCluster && (
              <ul className="space-y-1 pt-1">
                {activeCluster.localities.map((loc) => {
                  const checked = value.locality === loc;
                  return (
                    <li key={loc}>
                      <label className="flex items-center gap-2.5 min-h-[40px] py-1.5 text-sm sm:text-xs text-[#0B1A30]/85 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onChange({ locality: checked ? 'all' : loc })}
                          className="w-4 h-4 accent-[#0088FF] cursor-pointer"
                        />
                        <span>{loc}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </AccordionGroup>
      )}

      {sections.includes('cadence') && (
        <AccordionGroup title="Listing Type">
          <div className="inline-flex flex-wrap p-1 bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg gap-0.5">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'night', label: 'Nightly' },
                { key: 'month', label: 'Monthly' },
                { key: 'sale', label: 'For Sale' },
              ] as { key: RateCadence | 'all'; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChange({ cadence: opt.key })}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  value.cadence === opt.key
                    ? 'bg-[#0B1A30] text-white'
                    : 'text-[#0B1A30]/75 hover:text-[#0B1A30]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </AccordionGroup>
      )}

      {sections.includes('beds') && value.category !== 'commercial' && value.category !== 'plot' && (
        <AccordionGroup title="Bedrooms">
          <div className="flex flex-wrap gap-1.5">
            {['', '1', '2', '3'].map((b) => (
              <button
                key={b || 'any'}
                type="button"
                onClick={() => onChange({ bedrooms: b })}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  value.bedrooms === b
                    ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                    : 'bg-[#FAFAF7] text-[#0B1A30]/75 border-[#0B1A30]/15'
                }`}
              >
                {b === '' ? 'Any' : b === '3' ? '3+ BHK' : `${b} BHK`}
              </button>
            ))}
          </div>
        </AccordionGroup>
      )}

      {sections.includes('amenities') && (
        <AccordionGroup title="Himalayan Amenities">
          <ul className="space-y-1.5">
            {ALL_HIMALAYAN_AMENITIES.map((amenity) => {
              const selected = value.amenities.includes(amenity);
              return (
                <li key={amenity}>
                  <label className="flex items-center gap-2.5 min-h-[40px] text-sm sm:text-xs text-[#0B1A30]/85 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleAmenity(amenity)}
                      className="w-4 h-4 accent-[#1E4D3B] cursor-pointer"
                    />
                    <span>{amenity}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </AccordionGroup>
      )}

      {sections.includes('flags') && (
        <AccordionGroup title="Verification">
          <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
            <span className="text-xs font-medium text-[#0B1A30]/85">
              Azure Squid Certified only
            </span>
            <input
              type="checkbox"
              checked={value.certifiedOnly}
              onChange={(e) => onChange({ certifiedOnly: e.target.checked })}
              className="w-4 h-4 accent-[#0088FF] cursor-pointer"
            />
          </label>
        </AccordionGroup>
      )}
    </div>
  );
}
