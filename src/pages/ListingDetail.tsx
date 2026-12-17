import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Flag,
  Heart,
  Images,
  Info,
  MapPin,
  MessageCircle,
  Mountain,
  Share2,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { PhotoCarousel } from '../components/market/PhotoCarousel';
import { PhotoViewer } from '../components/market/PhotoViewer';
import { RailCard } from '../components/market/RailCard';
import { Sheet } from '../components/market/Sheet';
import { SeoHead } from '../components/SeoHead';
import { useMarketplace } from '../context/MarketplaceContext';
import { useEcosystem } from '../context/EcosystemContext';

const PropertyMap = lazy(() =>
  import('../components/PropertyMap').then((m) => ({ default: m.PropertyMap }))
);
import { CLUSTER_MAP } from '../data/sikkimLocations';
import {
  apiGetListingDetail,
  apiSubmitReport,
  formatINR,
  formatListingPrice,
  formatListingRateLine,
  shareListing,
  timeAgo,
} from '../lib/api';
import { apiCreateManagedEnquiry, recordRecentlyViewedId } from '../lib/ecosystemApi';
import type { CrmEnquiryLead } from '../types/ecosystem';
import {
  CATEGORY_LABELS,
  SHORT_CATEGORY_LABELS,
  type PropertyListing,
  type WhatsAppInquiryPayload,
} from '../types/property';

const SECTION_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'details', label: 'Features & Terms' },
  { id: 'rules', label: 'House Rules' },
  { id: 'location', label: 'Location' },
  { id: 'host', label: 'Local Host' },
];

export function ListingDetail() {
  const { id = '' } = useParams();
  const { properties, savedIds, toggleSaved, openWhatsAppBooking } = useMarketplace();
  const { actor, refreshWorkspace } = useEcosystem();
  const [listing, setListing] = useState<PropertyListing | null>(null);
  const [similar, setSimilar] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [shareNote, setShareNote] = useState('');

  // Inline Asquid Managed Enquiry Lead Form state
  const [leadName, setLeadName] = useState('');
  const [leadCheckIn, setLeadCheckIn] = useState('');
  const [leadType, setLeadType] =
    useState<WhatsAppInquiryPayload['inquiryType']>('Book Stay Dates');
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState('');
  const [submittedLead, setSubmittedLead] = useState<CrmEnquiryLead | null>(null);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Listing details seem inaccurate');
  const [reportNotes, setReportNotes] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setSubmittedLead(null);
    setLeadError('');
    if (actor?.role === 'customer' && !leadName) {
      setLeadName(actor.name);
    }

    apiGetListingDetail(id)
      .then((res) => {
        if (!active) return;
        if (res) {
          setListing(res.item);
          recordRecentlyViewedId(res.item.id);
          setSimilar(res.similar);
          setLeadType(
            res.item.cadence === 'sale'
              ? 'Plot / Home Valuation & Visit'
              : res.item.cadence === 'night'
              ? 'Book Stay Dates'
              : 'Monthly / PG Inquiry'
          );
        } else {
          const fallback = properties.find((p) => p.id === id || p.slug === id) ?? null;
          if (fallback) {
            setListing(fallback);
            recordRecentlyViewedId(fallback.id);
            setLeadType(
              fallback.cadence === 'sale'
                ? 'Plot / Home Valuation & Visit'
                : fallback.cadence === 'night'
                ? 'Book Stay Dates'
                : 'Monthly / PG Inquiry'
            );
            setSimilar(
              properties
                .filter(
                  (p) =>
                    p.id !== fallback.id &&
                    (p.clusterId === fallback.clusterId || p.category === fallback.category)
                )
                .slice(0, 6)
            );
          } else {
            setNotFound(true);
          }
        }
      })
      .catch(() => {
        if (!active) return;
        const fallback = properties.find((p) => p.id === id || p.slug === id) ?? null;
        if (fallback) {
          setListing(fallback);
          recordRecentlyViewedId(fallback.id);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [id, properties]);

  async function handleShare() {
    if (!listing) return;
    const res = await shareListing(listing);
    if (res === 'copied') {
      setShareNote('Link copied');
      window.setTimeout(() => setShareNote(''), 1800);
    }
  }

  async function handleLeadSubmit(e: FormEvent) {
    e.preventDefault();
    if (!listing) return;
    setLeadError('');
    if (leadName.trim().length < 2) {
      setLeadError('Enter your name so our relationship advisor can coordinate with you.');
      return;
    }
    setLeadBusy(true);
    try {
      const lead = await apiCreateManagedEnquiry({
        listingId: listing.id,
        guestName: leadName.trim(),
        guestWhatsapp: actor?.role === 'customer' ? actor.phone : '',
        inquiryType: leadType,
        checkInDate: leadCheckIn,
        durationLabel: listing.minimumStay,
        guestsCount: 1,
        notes: 'Quick sidebar enquiry',
      });
      setSubmittedLead(lead);
      await refreshWorkspace();
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Could not log enquiry');
    } finally {
      setLeadBusy(false);
    }
  }

  async function handleReportSubmit(e: FormEvent) {
    e.preventDefault();
    if (!listing) return;
    await apiSubmitReport(listing.id, reportReason, reportNotes).catch(() => {});
    setReportDone(true);
  }

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-24 rounded-xl bg-[#F3F2EC] animate-pulse" />
        <div className="h-80 rounded-xl bg-[#F3F2EC] animate-pulse" />
        <div className="h-44 rounded-xl bg-[#F3F2EC] animate-pulse" />
      </main>
    );
  }

  if (notFound || !listing) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#0B1A30]">
          This Sikkim listing isn&apos;t available
        </h1>
        <p className="text-sm text-[#0B1A30]/70">
          It may have been booked or paused by the local host.
        </p>
        <Link
          to="/explore"
          className="inline-flex px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg"
        >
          Explore other mountain spaces
        </Link>
      </main>
    );
  }

  const allPhotos = [listing.imageUrl, ...listing.secondaryImages];
  const secondaryPhotos = listing.secondaryImages.slice(0, 2);
  const cluster = CLUSTER_MAP[listing.clusterId];
  const isSaved = savedIds.includes(listing.id);
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://azure-squid-properties.azure-squid-properties.workers.dev';
  const unitSuffix = listing.cadence === 'sale' ? '' : `/${listing.cadence}`;
  const seoTitle = `${listing.title} — ${formatINR(listing.rate)}${unitSuffix} in ${listing.locality} | Azure Squid`;
  const seoDesc = `${listing.subtitle}. ${listing.capacityLabel} in ${listing.locality} (${listing.elevationFt.toLocaleString('en-IN')} ft). Verified by Azure Squid Properties.`;
  const listingSchemaType =
    listing.cadence === 'night' ? 'LodgingBusiness' : 'RealEstateListing';

  return (
    <main className="min-h-screen bg-[#FAFAF7] pb-24 lg:pb-16">
      <SeoHead
        title={seoTitle}
        description={seoDesc.slice(0, 160)}
        canonicalPath={`/listing/${listing.id}`}
        image={listing.imageUrl}
        imageAlt={`${listing.title} in ${listing.locality}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': listingSchemaType,
              name: listing.title,
              description: listing.description,
              url: `${origin}/listing/${listing.id}`,
              image: allPhotos.map((u) => (u.startsWith('http') ? u : `${origin}${u}`)),
              address: {
                '@type': 'PostalAddress',
                addressLocality: listing.locality,
                addressRegion: 'Sikkim',
                addressCountry: 'IN',
              },
              geo: {
                '@type': 'GeoCoordinates',
                latitude: listing.latitude,
                longitude: listing.longitude,
              },
              offers: {
                '@type': 'Offer',
                price: listing.rate,
                priceCurrency: 'INR',
                availability:
                  listing.status === 'Active'
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                url: `${origin}/listing/${listing.id}`,
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: cluster?.name ?? 'Sikkim',
                  item: `${origin}/explore?cluster=${listing.clusterId}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: listing.title,
                  item: `${origin}/listing/${listing.id}`,
                },
              ],
            },
          ],
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Top Breadcrumb + 99acres Summary Header */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link
                to="/explore"
                aria-label="Back to spaces"
                className="md:hidden inline-flex items-center gap-1 min-h-[44px] px-3 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/12 text-xs font-semibold text-[#0B1A30]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Spaces</span>
              </Link>
              <nav aria-label="Breadcrumb" className="hidden md:flex text-xs text-[#0B1A30]/65 flex-wrap items-center gap-1.5">
                <Link to="/" className="hover:text-[#0088FF]">
                  Home
                </Link>
                <span>/</span>
                <Link to={`/explore?cluster=${listing.clusterId}`} className="hover:text-[#0088FF]">
                  {cluster?.name ?? 'Sikkim'}
                </Link>
                <span>/</span>
                <span className="text-[#0B1A30] font-medium">{listing.locality}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              {shareNote && (
                <span role="status" className="text-xs font-medium text-[#1E4D3B] mr-1">
                  {shareNote}
                </span>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[44px] md:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 md:py-1.5 text-xs font-medium bg-[#F3F2EC] border border-[#0B1A30]/12 rounded-xl md:rounded-lg hover:border-[#0088FF] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSaved(listing.id)}
                aria-pressed={isSaved}
                className={`min-h-[44px] md:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 md:py-1.5 text-xs font-medium rounded-xl md:rounded-lg border cursor-pointer ${
                  isSaved
                    ? 'bg-[#B4532A] text-white border-[#B4532A]'
                    : 'bg-[#F3F2EC] text-[#0B1A30] border-[#0B1A30]/12 hover:border-[#0088FF]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>

          <div className="pb-5 border-b border-[#0B1A30]/10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#0B1A30]/70">
                <span className="font-semibold text-[#0088FF]">
                  {CATEGORY_LABELS[listing.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {listing.locality}
                  {listing.subLocality ? ` (${listing.subLocality})` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {listing.elevationFt.toLocaleString('en-IN')} ft
                </span>
                <span aria-hidden="true">·</span>
                <span>Listed {timeAgo(listing.createdAt)}</span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#0B1A30] leading-tight">
                {listing.title}
              </h1>

              <p className="text-sm sm:text-base text-[#0B1A30]/75">
                {listing.subtitle}
              </p>
            </div>

            <div className="md:text-right shrink-0">
              {(() => {
                const price = formatListingPrice(listing.rate, listing.cadence);
                return (
                  <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1A30]">
                    {price.amount}
                    {price.unit && (
                      <span className="font-sans text-sm font-normal text-[#0B1A30]/65">
                        {' '}
                        {price.unit}
                      </span>
                    )}
                  </p>
                );
              })()}
              <p className="text-xs text-[#0B1A30]/70 mt-0.5">
                {listing.cadence === 'sale'
                  ? listing.docsStatus ?? 'Verified Docs · Freehold'
                  : listing.securityDeposit > 0
                  ? `Refundable deposit: ${formatINR(listing.securityDeposit)}`
                  : 'Zero security deposit'}
              </p>
            </div>
          </div>
        </div>

        {/* Mosaic Bento Photo Gallery (Desktop) & Carousel (Mobile) */}
        <section aria-label="Property photos" className="mb-8">
          {/* Mobile Carousel */}
          <div className="md:hidden rounded-xl overflow-hidden border border-[#0B1A30]/12">
            <PhotoCarousel
              urls={allPhotos}
              alt={listing.title}
              onOpen={setViewerIndex}
              eager
              aspectClass="aspect-[16/10]"
            />
          </div>

          {/* Desktop 99acres Mosaic Bento Grid */}
          <div className="hidden md:grid md:grid-cols-12 gap-3 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setViewerIndex(0)}
              className={`${
                secondaryPhotos.length > 0 ? 'md:col-span-8' : 'md:col-span-12'
              } relative h-[360px] lg:h-[410px] bg-[#0B1A30] overflow-hidden group cursor-pointer focus:outline-none`}
              aria-label={`Open full gallery for ${listing.title}`}
            >
              <img
                src={listing.imageUrl}
                alt={listing.title}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              {secondaryPhotos.length === 0 && (
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1A30]/85 text-[#FAFAF7] text-xs font-medium">
                  <Images className="w-3.5 h-3.5 text-[#00D2FF]" />
                  View photo
                </span>
              )}
            </button>

            {secondaryPhotos.length > 0 && (
              <div className="md:col-span-4 grid grid-rows-2 gap-3 h-[360px] lg:h-[410px]">
                {secondaryPhotos.map((src, idx) => {
                  const isLastTile = idx === secondaryPhotos.length - 1;
                  return (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setViewerIndex(idx + 1)}
                      className={`relative bg-[#0B1A30] overflow-hidden group cursor-pointer focus:outline-none ${
                        secondaryPhotos.length === 1 ? 'row-span-2' : ''
                      }`}
                      aria-label={`View photo ${idx + 2} of ${allPhotos.length}`}
                    >
                      <img
                        src={src}
                        alt={`${listing.title} view ${idx + 2}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      {isLastTile && (
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1A30]/90 text-[#FAFAF7] text-xs font-semibold shadow-sm">
                          <Images className="w-3.5 h-3.5 text-[#00D2FF]" />
                          View all {allPhotos.length} photos
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* 99acres 4-Column Property Overview Spec Grid */}
            <section id="overview" className="space-y-4">
              <dl className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#0B1A30]/10 bg-[#F3F2EC] border border-[#0B1A30]/12 rounded-xl overflow-hidden">
                <div className="p-4">
                  <dt className="text-[11px] font-medium text-[#0B1A30]/60 uppercase tracking-wider">
                    Configuration
                  </dt>
                  <dd className="text-sm font-semibold text-[#0B1A30] mt-1">
                    {listing.capacityLabel}
                  </dd>
                  <dd className="text-xs text-[#0B1A30]/70 mt-0.5">
                    {listing.areaSqFt
                      ? `${listing.areaSqFt} sq ft`
                      : SHORT_CATEGORY_LABELS[listing.category]}
                  </dd>
                </div>

                <div className="p-4">
                  <dt className="text-[11px] font-medium text-[#0B1A30]/60 uppercase tracking-wider">
                    {listing.cadence === 'sale' ? 'Price & Title' : 'Rent & Deposit'}
                  </dt>
                  <dd className="font-mono text-sm font-semibold tabular-nums text-[#0B1A30] mt-1">
                    {formatListingRateLine(listing.rate, listing.cadence)}
                  </dd>
                  <dd className="text-xs text-[#0B1A30]/70 mt-0.5">
                    {listing.cadence === 'sale'
                      ? listing.docsStatus ?? 'Verified Title'
                      : listing.securityDeposit > 0
                      ? `${formatINR(listing.securityDeposit)} deposit`
                      : 'Zero deposit'}
                  </dd>
                </div>

                <div className="p-4">
                  <dt className="text-[11px] font-medium text-[#0B1A30]/60 uppercase tracking-wider">
                    {listing.cadence === 'sale' ? 'Road & Elevation' : 'Elevation & Transit'}
                  </dt>
                  <dd className="font-mono text-sm font-semibold tabular-nums text-[#0B1A30] mt-1">
                    {listing.roadAccess ?? `${listing.elevationFt.toLocaleString('en-IN')} ft`}
                  </dd>
                  <dd className="text-xs text-[#0B1A30]/70 mt-0.5 truncate">
                    {listing.distanceTag ?? listing.transitDistance}
                  </dd>
                </div>

                <div className="p-4">
                  <dt className="text-[11px] font-medium text-[#0B1A30]/60 uppercase tracking-wider">
                    {listing.cadence === 'sale' ? 'Plot / Structure' : 'Fiber & Min Stay'}
                  </dt>
                  <dd className="text-sm font-semibold text-[#1E4D3B] mt-1 inline-flex items-center gap-1">
                    {listing.fiberSpeedMbps ? (
                      <>
                        <Wifi className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-mono tabular-nums">
                          {listing.fiberSpeedMbps} Mbps
                        </span>
                      </>
                    ) : (
                      <span>{listing.renovationPotential ? 'Renovation Ready' : 'Mountain Ready'}</span>
                    )}
                  </dd>
                  <dd className="text-xs text-[#0B1A30]/70 mt-0.5">
                    {listing.plotSizeLabel ?? `Min ${listing.minimumStay}`}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Section Anchor Tabs */}
            <nav
              aria-label="Listing sections"
              className="flex items-center gap-6 border-b border-[#0B1A30]/12 overflow-x-auto no-scrollbar text-xs sm:text-sm font-semibold"
            >
              {SECTION_TABS.map((t) => (
                <a
                  key={t.id}
                  href={`#${t.id}`}
                  className="py-3 text-[#0B1A30]/70 hover:text-[#0088FF] whitespace-nowrap shrink-0 border-b-2 border-transparent hover:border-[#0088FF] transition-colors"
                >
                  {t.label}
                </a>
              ))}
            </nav>

            {/* About & Included Himalayan Features */}
            <section id="details" className="space-y-5">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                About this Sikkim space &amp; features
              </h2>

              <p className="text-sm sm:text-base text-[#0B1A30]/85 leading-relaxed">
                {listing.description}
              </p>

              <div className="pt-1">
                <h3 className="text-xs font-semibold text-[#0B1A30]/70 uppercase tracking-wider mb-3">
                  Included Himalayan Essentials
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#0B1A30]">
                  {listing.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2.5 p-3 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#1E4D3B] shrink-0" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* North Sikkim Permit Advisory if applicable */}
            {listing.permitNote && (
              <div className="p-5 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/15 flex items-start gap-3">
                <Info className="w-5 h-5 text-[#0088FF] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs sm:text-sm text-[#0B1A30]/85 leading-relaxed">
                  <div className="font-semibold text-[#0B1A30]">
                    North Sikkim Permit Advisory
                  </div>
                  <p>{listing.permitNote}</p>
                </div>
              </div>
            )}

            {/* House Rules & Mountain Norms */}
            <section id="rules" className="pt-4 border-t border-[#0B1A30]/10 space-y-3">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                House rules &amp; mountain norms
              </h2>
              <p className="text-xs text-[#0B1A30]/70">{listing.depositNote}</p>
              <ul className="space-y-2.5 text-sm text-[#0B1A30]/85">
                {listing.houseRules.map((rule) => (
                  <li
                    key={rule}
                    className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10"
                  >
                    <Mountain className="w-4 h-4 text-[#7C4D2B] shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Interactive Leaflet Map */}
            <section id="location" className="pt-4 border-t border-[#0B1A30]/10 space-y-3">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                Location &amp; valley pin
              </h2>
              <Suspense
                fallback={
                  <div className="w-full h-64 sm:h-72 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/12 animate-pulse" />
                }
              >
                <PropertyMap
                  latitude={listing.latitude}
                  longitude={listing.longitude}
                  title={listing.title}
                  locality={listing.locality}
                />
              </Suspense>
            </section>

            {/* Local Host Profile */}
            <section id="host" className="pt-4 border-t border-[#0B1A30]/10 space-y-4">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                Your local host
              </h2>

              <div className="bg-[#F3F2EC] border border-[#0B1A30]/12 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-serif text-lg font-semibold text-[#0B1A30]">
                      {listing.host.headline}
                    </h3>
                    <p className="text-xs text-[#1E4D3B] font-medium flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      {listing.trustBadges.join(' · ')}
                    </p>
                  </div>
                  <div className="text-xs text-[#0B1A30]/70 font-mono tabular-nums">
                    {listing.host.yearsHosting} yrs hosting · {listing.host.responseTime}
                  </div>
                </div>

                <p className="text-sm text-[#0B1A30]/80 leading-relaxed">
                  {listing.host.bio}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#0B1A30]/10 text-xs text-[#0B1A30]/70">
                  <span>Languages: {listing.host.languages.join(', ')}</span>
                  <button
                    type="button"
                    onClick={() => openWhatsAppBooking(listing)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Enquire Now via Asquid</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Report listing link */}
            <div className="pt-4 border-t border-[#0B1A30]/10 flex items-center justify-between text-xs text-[#0B1A30]/60">
              <span>Notice outdated pricing or details?</span>
              <button
                type="button"
                onClick={() => {
                  setReportDone(false);
                  setReportOpen(true);
                }}
                className="inline-flex items-center gap-1 font-medium hover:text-[#B4532A] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Flag listing</span>
              </button>
            </div>
          </div>

          {/* Right Independently Scrollable WhatsApp Lead Capture Card (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:overscroll-contain panel-scrollbar rounded-xl">
            <div className="bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-xl p-6 space-y-4 shadow-sm">
              <div className="pb-3 border-b border-[#0B1A30]/10 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0088FF]">
                    Managed by Asquid Operations
                  </p>
                  <h2 className="font-serif text-lg font-semibold text-[#0B1A30] mt-0.5">
                    {listing.host.headline}
                  </h2>
                  <p className="text-xs text-[#0B1A30]/70 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#0088FF]" />
                    {listing.locality} · Verified Availability Check
                  </p>
                </div>
              </div>

              {submittedLead ? (
                <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#16A34A]/35 space-y-3">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    Logged as {submittedLead.enquiryCode}
                  </p>
                  <p className="text-xs text-[#334155]">
                    Your advisor will confirm availability with the owner and schedule your visit.
                  </p>
                  <Link
                    to="/dashboard?tab=enquiries"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors"
                  >
                    <span>Track in My Enquiries</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSubmittedLead(null)}
                    className="w-full py-1.5 text-xs font-medium text-[#0B1A30]/70 hover:text-[#0B1A30] cursor-pointer"
                  >
                    Submit another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="pdp-lead-type"
                      className="block text-[11px] font-semibold text-[#0B1A30]/75 mb-1"
                    >
                      Enquiry purpose
                    </label>
                    <select
                      id="pdp-lead-type"
                      value={leadType}
                      onChange={(e) =>
                        setLeadType(e.target.value as WhatsAppInquiryPayload['inquiryType'])
                      }
                      className="w-full px-3 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                    >
                      <option value="Book Stay Dates">Book Stay Dates</option>
                      <option value="Schedule Property Visit">Schedule Property Visit</option>
                      <option value="Monthly / PG Inquiry">Monthly / PG Inquiry</option>
                      <option value="Plot / Home Valuation & Visit">Plot / Home Valuation &amp; Visit</option>
                      <option value="Monthly / Commercial Inquiry">
                        Monthly / Commercial Inquiry
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pdp-lead-name"
                      className="block text-[11px] font-semibold text-[#0B1A30]/75 mb-1"
                    >
                      Your name *
                    </label>
                    <input
                      id="pdp-lead-name"
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="e.g., Rohan Sharma"
                      className="w-full px-3 py-2 text-xs bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pdp-lead-date"
                      className="block text-[11px] font-semibold text-[#0B1A30]/75 mb-1"
                    >
                      Preferred check-in / visit date
                    </label>
                    <input
                      id="pdp-lead-date"
                      type="date"
                      value={leadCheckIn}
                      onChange={(e) => setLeadCheckIn(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>

                  {leadError && (
                    <p role="alert" className="text-xs font-medium text-[#B4532A]">
                      {leadError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={leadBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>{leadBusy ? 'Submitting to CRM...' : 'Enquire Now'}</span>
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => openWhatsAppBooking(listing)}
                className="w-full py-2 text-xs font-semibold text-[#0088FF] hover:text-[#0B1A30] border-t border-[#0B1A30]/10 pt-3 cursor-pointer"
              >
                Add team size, duration &amp; custom notes
              </button>

              <p className="text-[11px] text-[#0B1A30]/65 leading-relaxed text-center">
                Asquid Operations confirms owner availability &amp; schedules visits while keeping both parties&apos; phone numbers private.
              </p>
            </div>
          </aside>
        </div>

        {/* More like this horizontal rail */}
        {similar.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#0B1A30]/10 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#0B1A30]">
              More mountain spaces nearby
            </h2>
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {similar.map((item) => (
                <RailCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Thumb-Zone Sticky Action Bar (bottom-0 since BottomNav yields on detail view) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1A30]/95 backdrop-blur-md text-[#FAFAF7] px-4 py-3 pb-safe flex items-center justify-between gap-3 border-t border-[#FAFAF7]/15">
        <div className="min-w-0">
          {(() => {
            const price = formatListingPrice(listing.rate, listing.cadence);
            return (
              <p className="font-mono text-base font-semibold tabular-nums">
                {price.amount}
                {price.unit && (
                  <span className="font-sans text-xs font-normal text-[#FAFAF7]/70">
                    {price.unit}
                  </span>
                )}
              </p>
            );
          })()}
          <p className="text-[11px] text-[#00D2FF] truncate">
            {listing.cadence === 'sale'
              ? listing.docsStatus ?? 'Verified Docs'
              : listing.securityDeposit > 0
              ? `Deposit ${formatINR(listing.securityDeposit)}`
              : 'Zero deposit'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openWhatsAppBooking(listing)}
          className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0088FF] hover:bg-[#1155CC] active:scale-[0.98] rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all"
        >
          <span>{listing.cadence === 'sale' ? 'Enquire / Site Visit' : 'Enquire Now'}</span>
        </button>
      </div>

      {viewerIndex !== null && (
        <PhotoViewer
          urls={allPhotos}
          start={viewerIndex}
          alt={listing.title}
          onClose={() => setViewerIndex(null)}
        />
      )}

      <Sheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report an issue with this listing"
      >
        {reportDone ? (
          <div className="space-y-3 py-2">
            <p className="text-sm font-semibold text-[#1E4D3B]">
              Thank you—your report was logged to our review queue.
            </p>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div>
              <label htmlFor="rep-reason" className="block text-xs font-semibold mb-1">
                What seems off?
              </label>
              <select
                id="rep-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              >
                <option value="Listing details seem inaccurate">Listing details seem inaccurate</option>
                <option value="Property already occupied">Property already occupied</option>
                <option value="Host WhatsApp unresponsive">Host WhatsApp unresponsive</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="rep-details" className="block text-xs font-semibold mb-1">
                Details (optional)
              </label>
              <textarea
                id="rep-details"
                rows={3}
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg cursor-pointer"
            >
              Submit Report
            </button>
          </form>
        )}
      </Sheet>
    </main>
  );
}
