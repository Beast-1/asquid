import type {
  FilterState,
  HimalayanAmenity,
  PropertyCategory,
  PropertyListing,
  PropertyVertical,
  RateCadence,
  SikkimClusterId,
  SortOption,
} from '../types/property';
import { isMonthlyListing, isSaleListing, isStayListing } from './api';
import { CLUSTER_MAP } from '../data/sikkimLocations';

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  vertical: 'all',
  category: 'all',
  clusterId: 'all',
  locality: 'all',
  cadence: 'all',
  amenities: [],
  minRate: null,
  maxRate: null,
  bedrooms: '',
  certifiedOnly: false,
  sort: 'featured',
};

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Curated & Featured' },
  { value: 'newest', label: 'Newly Listed' },
  { value: 'price_asc', label: 'Rate: Low to High' },
  { value: 'price_desc', label: 'Rate: High to Low' },
];

export const NIGHTLY_BUDGET_PRESETS = [
  { label: 'Under ₹3,000/night', min: null, max: 3000 },
  { label: '₹3,000 – ₹4,500/night', min: 3000, max: 4500 },
];

export const MONTHLY_BUDGET_PRESETS = [
  { label: 'PGs Under ₹10,000/mo', min: null, max: 10000 },
  { label: '₹10,000 – ₹30,000/mo', min: 10000, max: 30000 },
  { label: 'Studios & Retail ₹30k+/mo', min: 30000, max: null },
];

export const SALE_BUDGET_PRESETS = [
  { label: 'Under ₹50L', min: null, max: 5000000 },
  { label: '₹50L – ₹1 Cr', min: 5000000, max: 10000000 },
  { label: '₹1 Cr+', min: 10000000, max: null },
];

export function filtersFromSearchParams(sp: URLSearchParams): FilterState {
  const verticalRaw = sp.get('vertical');
  const vertical: PropertyVertical | 'all' =
    verticalRaw === 'stays' || verticalRaw === 'monthly' || verticalRaw === 'sale'
      ? verticalRaw
      : 'all';
  const category = (sp.get('category') as PropertyCategory | 'all') || 'all';
  const clusterId = (sp.get('cluster') as SikkimClusterId | 'all') || 'all';
  const locality = sp.get('locality') || 'all';
  const cadence = (sp.get('cadence') as RateCadence | 'all') || 'all';
  const search = sp.get('q') || '';
  const minRateRaw = sp.get('minRate');
  const maxRateRaw = sp.get('maxRate');
  const bedrooms = sp.get('beds') || '';
  const certifiedOnly = sp.get('certified') === '1';
  const sort = (sp.get('sort') as SortOption) || 'featured';
  const amenitiesRaw = sp.get('amenities');
  const amenities = amenitiesRaw
    ? (amenitiesRaw.split(',').filter(Boolean) as HimalayanAmenity[])
    : [];

  return {
    search,
    vertical,
    category,
    clusterId,
    locality,
    cadence,
    amenities,
    minRate: minRateRaw ? Number(minRateRaw) : null,
    maxRate: maxRateRaw ? Number(maxRateRaw) : null,
    bedrooms,
    certifiedOnly,
    sort,
  };
}

export function searchParamsFromFilters(f: FilterState): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.search.trim()) sp.set('q', f.search.trim());
  if (f.vertical !== 'all') sp.set('vertical', f.vertical);
  if (f.category !== 'all') sp.set('category', f.category);
  if (f.clusterId !== 'all') sp.set('cluster', f.clusterId);
  if (f.locality !== 'all') sp.set('locality', f.locality);
  if (f.cadence !== 'all') sp.set('cadence', f.cadence);
  if (f.minRate != null) sp.set('minRate', String(f.minRate));
  if (f.maxRate != null) sp.set('maxRate', String(f.maxRate));
  if (f.bedrooms) sp.set('beds', f.bedrooms);
  if (f.certifiedOnly) sp.set('certified', '1');
  if (f.sort !== 'featured') sp.set('sort', f.sort);
  if (f.amenities.length > 0) sp.set('amenities', f.amenities.join(','));
  return sp;
}

export function activeFilterCount(f: FilterState): number {
  let n = 0;
  if (f.vertical !== 'all') n += 1;
  if (f.category !== 'all') n += 1;
  if (f.clusterId !== 'all') n += 1;
  if (f.locality !== 'all') n += 1;
  if (f.cadence !== 'all') n += 1;
  if (f.minRate != null || f.maxRate != null) n += 1;
  if (f.bedrooms) n += 1;
  if (f.certifiedOnly) n += 1;
  n += f.amenities.length;
  return n;
}

export function applyClientFilters(
  properties: PropertyListing[],
  filters: FilterState
): PropertyListing[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = properties.filter((p) => {
    if (filters.vertical === 'stays' && !isStayListing(p)) return false;
    if (filters.vertical === 'monthly' && !isMonthlyListing(p)) return false;
    if (filters.vertical === 'sale' && !isSaleListing(p)) return false;
    if (filters.category !== 'all' && p.category !== filters.category) return false;
    if (filters.clusterId !== 'all' && p.clusterId !== filters.clusterId) return false;
    if (filters.locality !== 'all' && p.locality !== filters.locality) return false;
    if (filters.cadence !== 'all' && p.cadence !== filters.cadence) return false;
    if (filters.minRate != null && p.rate < filters.minRate) return false;
    if (filters.maxRate != null && p.rate > filters.maxRate) return false;
    if (filters.bedrooms) {
      const reqBeds = Number(filters.bedrooms);
      const beds = p.bedrooms ?? 0;
      if (reqBeds >= 3 ? beds < 3 : beds !== reqBeds) return false;
    }
    if (filters.certifiedOnly && !p.trustBadges.includes('Azure Squid Certified')) {
      return false;
    }
    if (filters.amenities.length > 0) {
      const hasAll = filters.amenities.every((a) => p.amenities.includes(a));
      if (!hasAll) return false;
    }
    if (query) {
      const clusterName = CLUSTER_MAP[p.clusterId]?.name ?? '';
      const haystack = [
        p.title,
        p.subtitle,
        p.locality,
        p.subLocality ?? '',
        clusterName,
        p.host.name,
        p.host.headline,
        p.distanceTag ?? '',
        p.plotSizeLabel ?? '',
        p.roadAccess ?? '',
        p.docsStatus ?? '',
        p.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'price_asc') return a.rate - b.rate;
    if (filters.sort === 'price_desc') return b.rate - a.rate;
    if (filters.sort === 'newest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
  });
}
