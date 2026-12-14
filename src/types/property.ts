export type PropertyCategory =
  | 'homestay'
  | 'workation'
  | 'cottage'
  | 'commercial'
  | 'residential';

export type SikkimClusterId =
  | 'east-sikkim'
  | 'west-sikkim'
  | 'south-sikkim'
  | 'north-sikkim'
  | 'foothills-transit';

export type HimalayanAmenity =
  | 'Mountain View'
  | 'High-Speed Fiber Wifi'
  | 'Room Heater/Geyser Available'
  | 'Home-Cooked Meals'
  | 'Parking Accessible'
  | 'Workstation Desk';

export type TrustBadge =
  | 'Verified Local Host'
  | 'Azure Squid Certified'
  | 'Community Homestay';

export type RateCadence = 'night' | 'month';

export interface HostProfile {
  name: string;
  town: string;
  headline: string;
  isSuperhost: boolean;
  yearsHosting: number;
  languages: string[];
  whatsappNumber: string;
  bio: string;
  responseTime: string;
}

export interface PropertyListing {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: PropertyCategory;
  clusterId: SikkimClusterId;
  locality: string;
  subLocality?: string;
  elevationFt: number;
  rate: number;
  cadence: RateCadence;
  securityDeposit: number;
  depositNote: string;
  minimumStay: string;
  capacityLabel: string;
  bedrooms?: number;
  areaSqFt?: number;
  imageUrl: string;
  secondaryImages: string[];
  amenities: HimalayanAmenity[];
  fiberSpeedMbps?: number;
  trustBadges: TrustBadge[];
  host: HostProfile;
  houseRules: string[];
  permitNote?: string;
  transitDistance: string;
  description: string;
  latitude: number;
  longitude: number;
  status: 'Active' | 'Occupied' | 'Seasonal Pause';
  featured?: boolean;
  createdAt: string;
}

export interface SikkimCluster {
  id: SikkimClusterId;
  name: string;
  tagline: string;
  localities: string[];
  elevationRange: string;
  permitRequired: boolean;
  permitSummary?: string;
  transitGateway: string;
}

export interface DemandItem {
  id: string;
  sessionKey?: string;
  posterName: string;
  whatsappNumber?: string;
  category: PropertyCategory;
  clusterId: SikkimClusterId;
  place: string;
  minBudget: number | null;
  maxBudget: number | null;
  cadence: RateCadence;
  bedrooms: number | null;
  note: string;
  status: 'open' | 'fulfilled' | 'closed';
  createdAt: string;
}

export interface WhatsAppInquiryPayload {
  listingId: string;
  guestName: string;
  guestWhatsapp: string;
  inquiryType: 'Book Stay Dates' | 'Schedule Property Visit' | 'Monthly / Commercial Inquiry';
  checkInDate: string;
  durationLabel: string;
  guestsCount: number;
  notes: string;
}

export interface WhatsAppInquiryRecord extends WhatsAppInquiryPayload {
  id: string;
  createdAt: string;
}

export interface PlaceSummary {
  locality: string;
  clusterId: SikkimClusterId;
  category: PropertyCategory;
  cadence: RateCadence;
  count: number;
}

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export interface FilterState {
  search: string;
  category: PropertyCategory | 'all';
  clusterId: SikkimClusterId | 'all';
  locality: string;
  cadence: RateCadence | 'all';
  amenities: HimalayanAmenity[];
  minRate: number | null;
  maxRate: number | null;
  bedrooms: string;
  certifiedOnly: boolean;
  sort: SortOption;
}

export const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  homestay: 'Mountain Homestays & Lodges',
  workation: 'Workation Rooms & Nomad Retreats',
  cottage: 'Traditional Cottages & Farmhouses',
  commercial: 'Commercial Spaces & Cafes',
  residential: 'Residential Houses & Rooms',
};

export const SHORT_CATEGORY_LABELS: Record<PropertyCategory, string> = {
  homestay: 'Homestays & Lodges',
  workation: 'Workation Retreats',
  cottage: 'Cottages & Farmhouses',
  commercial: 'Commercial & Cafes',
  residential: 'Residential Rentals',
};

export const CATEGORY_SUBTITLES: Record<PropertyCategory, string> = {
  homestay: 'Curated community stays',
  workation: 'High-speed fiber & desks',
  cottage: 'Wooden & stone retreats',
  commercial: 'Retail & cafe spaces',
  residential: 'Long-term local homes',
};

export const ALL_HIMALAYAN_AMENITIES: HimalayanAmenity[] = [
  'Mountain View',
  'High-Speed Fiber Wifi',
  'Room Heater/Geyser Available',
  'Home-Cooked Meals',
  'Parking Accessible',
  'Workstation Desk',
];
