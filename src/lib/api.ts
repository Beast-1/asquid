import type {
  DemandItem,
  PlaceSummary,
  PropertyListing,
  WhatsAppInquiryPayload,
  WhatsAppInquiryRecord,
} from '../types/property';

const SESSION_KEY_STORAGE = 'azuresquid_session_key_v1';
const RECENT_SEARCHES_KEY = 'azuresquid_recent_searches_v1';

export const AZURE_SQUID_CONCIERGE_WHATSAPP = '919832011402';

export function getSessionKey(): string {
  try {
    let key = localStorage.getItem(SESSION_KEY_STORAGE);
    if (!key) {
      key = `azs-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem(SESSION_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return 'azs-guest-session';
  }
}

export function whatsappDeepLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatListingPrice(
  rate: number,
  cadence: PropertyListing['cadence']
): { amount: string; unit: string } {
  if (cadence === 'sale') {
    if (rate >= 10000000) {
      const cr = (rate / 10000000).toFixed(2).replace(/\.?0+$/, '');
      return { amount: `₹${cr} Cr`, unit: '' };
    }
    if (rate >= 100000) {
      const lakhs = (rate / 100000).toFixed(1).replace(/\.0$/, '');
      return { amount: `₹${lakhs}L`, unit: '' };
    }
    return { amount: formatINR(rate), unit: '' };
  }
  return {
    amount: formatINR(rate),
    unit: cadence === 'night' ? '/night' : '/mo',
  };
}

export function formatListingRateLine(
  rate: number,
  cadence: PropertyListing['cadence']
): string {
  const { amount, unit } = formatListingPrice(rate, cadence);
  return `${amount}${unit}`;
}

export function isStayListing(p: PropertyListing): boolean {
  if (p.vertical) return p.vertical === 'stays';
  return p.category === 'homestay' || p.category === 'workation' || p.category === 'cottage';
}

export function isMonthlyListing(p: PropertyListing): boolean {
  if (p.vertical) return p.vertical === 'monthly';
  return (
    p.category === 'pg' ||
    p.category === 'residential' ||
    (p.category === 'commercial' && p.cadence === 'month')
  );
}

export function isSaleListing(p: PropertyListing): boolean {
  if (p.vertical) return p.vertical === 'sale';
  return p.category === 'plot' || p.cadence === 'sale';
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function isAddedThisWeek(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() <= 7 * 24 * 60 * 60 * 1000;
}

export interface RecentSearch {
  label: string;
  to: string;
}

export function getRecentSearches(): RecentSearch[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? (JSON.parse(raw) as RecentSearch[]) : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(entry: RecentSearch): void {
  try {
    const prev = getRecentSearches().filter((r) => r.to !== entry.to);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([entry, ...prev].slice(0, 4)));
  } catch {
    // ignore storage errors
  }
}

export async function shareListing(property: PropertyListing): Promise<'shared' | 'copied' | 'ignored'> {
  const url = `${window.location.origin}/listing/${property.id}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: `${property.title} — ${property.locality}`,
        text: `${formatListingRateLine(property.rate, property.cadence)} on Azure Squid Properties`,
        url,
      });
      return 'shared';
    } catch {
      // fall back to clipboard
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return 'copied';
    } catch {
      return 'ignored';
    }
  }
  return 'ignored';
}

export async function apiGetListings(params?: {
  category?: string;
  cluster?: string;
  locality?: string;
  cadence?: string;
  q?: string;
}): Promise<PropertyListing[]> {
  const sp = new URLSearchParams();
  if (params?.category && params.category !== 'all') sp.set('category', params.category);
  if (params?.cluster && params.cluster !== 'all') sp.set('cluster', params.cluster);
  if (params?.locality && params.locality !== 'all') sp.set('locality', params.locality);
  if (params?.cadence && params.cadence !== 'all') sp.set('cadence', params.cadence);
  if (params?.q) sp.set('q', params.q);
  const qs = sp.toString();
  const res = await fetch(`/api/listings${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error('Failed to load Sikkim properties');
  const data = (await res.json()) as { items: PropertyListing[] };
  return data.items;
}

export async function apiGetListingDetail(
  id: string
): Promise<{ item: PropertyListing; similar: PropertyListing[] } | null> {
  const res = await fetch(`/api/listings/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to load property');
  return (await res.json()) as { item: PropertyListing; similar: PropertyListing[] };
}

export async function apiGetPlaces(): Promise<PlaceSummary[]> {
  const res = await fetch('/api/places');
  if (!res.ok) return [];
  const data = (await res.json()) as { places: PlaceSummary[] };
  return data.places;
}

export async function apiGetDemands(category = 'all'): Promise<DemandItem[]> {
  const sp = new URLSearchParams();
  if (category && category !== 'all') sp.set('category', category);
  sp.set('sessionKey', getSessionKey());
  const res = await fetch(`/api/demands?${sp.toString()}`);
  if (!res.ok) throw new Error('Failed to load Demand Board');
  const data = (await res.json()) as { demands: DemandItem[] };
  return data.demands;
}

export async function apiCreateDemand(payload: {
  posterName: string;
  whatsappNumber: string;
  category: DemandItem['category'];
  clusterId: DemandItem['clusterId'];
  place: string;
  minBudget: number | null;
  maxBudget: number | null;
  cadence: DemandItem['cadence'];
  bedrooms: number | null;
  note: string;
}): Promise<DemandItem> {
  const res = await fetch('/api/demands', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, sessionKey: getSessionKey() }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not post requirement');
  }
  const data = (await res.json()) as { demand: DemandItem };
  return data.demand;
}

export async function apiUpdateDemandStatus(
  id: string,
  status: 'fulfilled' | 'closed'
): Promise<void> {
  await fetch(`/api/demands/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, sessionKey: getSessionKey() }),
  });
}

export async function apiLogWhatsAppInquiry(
  payload: WhatsAppInquiryPayload
): Promise<WhatsAppInquiryRecord> {
  const res = await fetch('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Could not record inquiry');
  }
  const data = (await res.json()) as { inquiry: WhatsAppInquiryRecord };
  return data.inquiry;
}

export async function apiGetSavedIds(): Promise<string[]> {
  const sessionKey = getSessionKey();
  const res = await fetch(`/api/saved?sessionKey=${encodeURIComponent(sessionKey)}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { ids: string[] };
  return data.ids;
}

export async function apiToggleSaved(listingId: string): Promise<{ saved: boolean; ids: string[] }> {
  const res = await fetch('/api/saved/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionKey: getSessionKey(), listingId }),
  });
  if (!res.ok) throw new Error('Could not update shortlist');
  return (await res.json()) as { saved: boolean; ids: string[] };
}

export async function apiSubmitReport(
  listingId: string,
  reason: string,
  details: string
): Promise<void> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ listingId, reason, details }),
  });
  if (!res.ok) throw new Error('Could not submit report');
}
