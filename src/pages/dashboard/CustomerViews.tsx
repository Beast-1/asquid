import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  Heart,
  HelpCircle,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useEcosystem } from '../../context/EcosystemContext';
import { formatListingRateLine, isMonthlyListing, isSaleListing, isStayListing } from '../../lib/api';
import {
  apiCreateSupportTicket,
  apiMarkNotificationsRead,
  getRecentlyViewedIds,
} from '../../lib/ecosystemApi';
import {
  ChangePasswordCard,
  CustomerEnquiryTrackerCard,
  DashboardEmptyState,
  KpiTile,
  PropertyThumb,
  SectionHeader,
  StatusChip,
} from './DashboardShared';
import type { PropertyListing } from '../../types/property';

export type CustomerTabId =
  | 'overview'
  | 'explore'
  | 'saved'
  | 'enquiries'
  | 'appointments'
  | 'recent'
  | 'notifications'
  | 'profile'
  | 'support';

export function CustomerViews({
  activeTab,
  onSelectTab,
}: {
  activeTab: CustomerTabId;
  onSelectTab: (tab: CustomerTabId) => void;
}) {
  const { properties, savedIds, toggleSaved, openWhatsAppBooking } = useMarketplace();
  const { actor: maybeActor, workspace, refreshWorkspace, updateProfile } = useEcosystem();

  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreVertical, setExploreVertical] = useState<'all' | 'stays' | 'monthly' | 'sale'>('all');
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [selectedEnquiryIdx, setSelectedEnquiryIdx] = useState(0);

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketDone, setTicketDone] = useState('');

  const [profileName, setProfileName] = useState(maybeActor?.name ?? '');
  const [profilePhone, setProfilePhone] = useState(maybeActor?.phone ?? '');
  const [profileTown, setProfileTown] = useState(maybeActor?.town ?? '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileSaved, setProfileSaved] = useState('');

  if (!maybeActor) return null;
  const actor = maybeActor;

  const data = workspace?.customerData;
  const enquiries = data?.enquiries ?? [];
  const appointments = data?.appointments ?? [];
  const recommended = data?.recommendedProperties ?? properties.slice(0, 6);
  const savedProperties = properties.filter((p) => savedIds.includes(p.id));
  const recentIds = getRecentlyViewedIds();
  const recentProperties = recentIds
    .map((id) => properties.find((p) => p.id === id))
    .filter((p): p is PropertyListing => Boolean(p));

  const notifications = workspace?.notifications ?? [];
  const tickets = workspace?.supportTickets ?? [];

  const activeEnquiriesCount = enquiries.filter(
    (e) => e.stage !== 'closed_won' && e.stage !== 'closed_lost'
  ).length;
  const upcomingVisitsCount = appointments.filter(
    (a) => a.status === 'pending_owner' || a.status === 'confirmed' || a.status === 'rescheduled'
  ).length;

  async function handleTicketSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) return;
    setTicketBusy(true);
    setTicketDone('');
    try {
      await apiCreateSupportTicket(supportSubject.trim(), supportMessage.trim());
      setSupportSubject('');
      setSupportMessage('');
      setTicketDone('Support ticket logged with Asquid Operations.');
      await refreshWorkspace();
    } finally {
      setTicketBusy(false);
    }
  }

  if (activeTab === 'overview') {
    const activeEnquiry = enquiries[selectedEnquiryIdx] ?? enquiries[0];

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Customer Workspace"
          title={`Welcome back, ${actor.name.split(' ')[0]}`}
          subtitle="Track your active enquiries, upcoming property visits, and shortlisted spaces across Sikkim & Darjeeling."
          action={
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Explore Properties</span>
            </button>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiTile
            label="Active enquiries"
            value={activeEnquiriesCount}
            hint="Managed end-to-end by Asquid"
            accent="blue"
            icon={<MessageSquare className="w-4 h-4" />}
          />
          <KpiTile
            label="Upcoming visits"
            value={upcomingVisitsCount}
            hint="Escorted & verified slots"
            accent="green"
            icon={<Calendar className="w-4 h-4" />}
          />
          <KpiTile
            label="Saved properties"
            value={savedProperties.length}
            hint="Synced with shortlist"
            icon={<Heart className="w-4 h-4" />}
          />
          <KpiTile
            label="Recommended matches"
            value={recommended.length}
            hint="Verified Sikkim spaces"
            icon={<Sparkles className="w-4 h-4" />}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Enquiry Progress + Upcoming Visits */}
          <div className="xl:col-span-7 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Enquiry Progress
                </h2>
                <div className="flex items-center gap-3">
                  {enquiries.length > 1 && (
                    <select
                      aria-label="Select active enquiry"
                      value={selectedEnquiryIdx}
                      onChange={(e) => setSelectedEnquiryIdx(Number(e.target.value))}
                      className="px-2.5 py-1 text-xs bg-white border border-[#E4E6E1] rounded-md text-[#0B1A30]"
                    >
                      {enquiries.map((eq, i) => (
                        <option key={eq.id} value={i}>
                          {eq.enquiryCode} · {eq.locality}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTab('enquiries')}
                    className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    View all ({enquiries.length})
                  </button>
                </div>
              </div>

              {activeEnquiry ? (
                <CustomerEnquiryTrackerCard lead={activeEnquiry} compact />
              ) : (
                <DashboardEmptyState
                  title="No active enquiries yet"
                  description="Pick any verified stay, rental, PG, or plot and click Enquire Now so an advisor can check availability for you."
                  action={
                    <button
                      type="button"
                      onClick={() => onSelectTab('explore')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer"
                    >
                      Browse Verified Properties
                    </button>
                  }
                />
              )}
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Upcoming Visits
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('appointments')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  All appointments
                </button>
              </div>
              {appointments.length === 0 ? (
                <div className="p-5 text-xs text-[#5A687A]">
                  No property visits scheduled yet. Your advisor will post confirmed viewing slots here.
                </div>
              ) : (
                <div className="divide-y divide-[#E4E6E1]">
                  {appointments.slice(0, 3).map((apt) => (
                    <div key={apt.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#5A687A]">
                          <span className="font-mono font-semibold text-[#1155CC]">
                            {apt.enquiryCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {apt.proposedDate} · {apt.proposedSlot}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[#0B1A30] truncate">
                          {apt.propertyTitle}
                        </div>
                        <div className="text-xs text-[#5A687A]">{apt.locality}</div>
                      </div>
                      <StatusChip
                        label={apt.status.replace('_', ' ')}
                        tone={apt.status === 'confirmed' ? 'green' : 'amber'}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Recommendations & Shortlist Preview */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Recommended Properties
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('explore')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  Explore all
                </button>
              </div>
              <div className="divide-y divide-[#E4E6E1]">
                {recommended.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAFAF7] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PropertyThumb src={item.imageUrl} alt={item.title} />
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${item.id}`}
                          className="text-xs font-semibold text-[#0B1A30] hover:text-[#1155CC] truncate block"
                        >
                          {item.title}
                        </Link>
                        <div className="text-[11px] text-[#5A687A] mt-0.5">
                          {item.locality} ·{' '}
                          <span className="font-mono tabular-nums font-medium text-[#0B1A30]">
                            {formatListingRateLine(item.rate, item.cadence)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openWhatsAppBooking(item)}
                      className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      Enquire
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Saved Shortlist
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('saved')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  View ({savedProperties.length})
                </button>
              </div>
              {savedProperties.length === 0 ? (
                <div className="p-5 text-xs text-[#5A687A]">
                  Save properties while browsing to compare rates and localities here.
                </div>
              ) : (
                <div className="divide-y divide-[#E4E6E1]">
                  {savedProperties.slice(0, 3).map((p) => (
                    <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${p.id}`}
                          className="text-xs font-semibold text-[#0B1A30] hover:text-[#1155CC] truncate block"
                        >
                          {p.title}
                        </Link>
                        <div className="text-[11px] text-[#5A687A]">
                          {p.locality} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatListingRateLine(p.rate, p.cadence)}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/listing/${p.id}`}
                        className="text-[11px] font-medium text-[#1155CC] hover:underline shrink-0"
                      >
                        Open
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'explore') {
    const filtered = properties.filter((p) => {
      if (exploreVertical === 'stays' && !isStayListing(p)) return false;
      if (exploreVertical === 'monthly' && !isMonthlyListing(p)) return false;
      if (exploreVertical === 'sale' && !isSaleListing(p)) return false;
      if (!exploreQuery.trim()) return true;
      const q = exploreQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Verified Inventory"
          title="Explore Properties"
          subtitle="Submit a managed enquiry on any space and our advisors will verify availability and coordinate your visit."
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1A30] bg-white border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg whitespace-nowrap"
            >
              <span>Full Map View</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          }
        />

        <div className="bg-white border border-[#E4E6E1] rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${properties.length})` },
                { id: 'stays', label: 'Stays' },
                { id: 'monthly', label: 'Rentals & PGs' },
                { id: 'sale', label: 'Plots & Sales' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setExploreVertical(v.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  exploreVertical === v.id
                    ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                    : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1] hover:border-[#1155CC]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={exploreQuery}
              onChange={(e) => setExploreQuery(e.target.value)}
              placeholder="Search town, PG, rental, plot..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg focus:outline-none focus:border-[#0088FF]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <DashboardEmptyState
            title="No properties match your filter"
            description="Try clearing the search query or switching property categories."
            action={
              <button
                type="button"
                onClick={() => {
                  setExploreQuery('');
                  setExploreVertical('all');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const isSaved = savedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden flex flex-col hover:border-[#0B1A30]/25 transition-colors"
                >
                  <div className="aspect-[16/10] bg-[#F3F2EC] relative overflow-hidden">
                    <PropertyThumb
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSaved(item.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save property'}
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 border border-[#E4E6E1] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isSaved ? 'fill-[#B4532A] text-[#B4532A]' : 'text-[#0B1A30]'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5A687A]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-[#0088FF] shrink-0" />
                          {item.locality}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#0B1A30] shrink-0">
                          {formatListingRateLine(item.rate, item.cadence)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-sm font-semibold text-[#0B1A30]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#5A687A] mt-0.5 line-clamp-2">{item.subtitle}</p>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#E4E6E1]">
                      <button
                        type="button"
                        onClick={() => openWhatsAppBooking(item)}
                        className="flex-1 py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg transition-colors cursor-pointer"
                      >
                        Enquire Now
                      </button>
                      <Link
                        to={`/listing/${item.id}`}
                        className="px-3.5 py-2 text-xs font-medium text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'saved') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Shortlist"
          title="Saved Properties"
          subtitle="Compare your shortlisted spaces and click Enquire Now when you are ready for Asquid Operations to check availability."
        />
        {savedProperties.length === 0 ? (
          <DashboardEmptyState
            title="No saved properties yet"
            description="Bookmark properties across Sikkim & Darjeeling to compare rates, deposit terms, and locations side by side."
            action={
              <button
                type="button"
                onClick={() => onSelectTab('explore')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
              >
                Explore Properties
              </button>
            }
          />
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-xs font-medium text-[#5A687A]">
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Locality</th>
                    <th className="py-3 px-4">Capacity / Terms</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {savedProperties.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAFAF7] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <PropertyThumb src={item.imageUrl} alt={item.title} />
                          <div className="min-w-0">
                            <Link
                              to={`/listing/${item.id}`}
                              className="text-sm font-semibold text-[#0B1A30] hover:text-[#1155CC] block truncate"
                            >
                              {item.title}
                            </Link>
                            <div className="text-[#5A687A] capitalize">{item.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#334155]">{item.locality}</td>
                      <td className="py-3 px-4 text-[#5A687A]">
                        <div>{item.capacityLabel}</div>
                        <div className="text-[11px]">{item.minimumStay}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1A30]">
                        {formatListingRateLine(item.rate, item.cadence)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openWhatsAppBooking(item)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Enquire Now
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSaved(item.id)}
                            className="px-3 py-1.5 text-xs font-medium text-[#5A687A] hover:text-[#B91C1C] border border-[#E4E6E1] rounded-lg cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'enquiries') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Enquiry Tracking"
          title="My Enquiries"
          subtitle="Live milestone progress from enquiry receipt to owner availability check, visit scheduling, and deal closure."
        />
        {enquiries.length === 0 ? (
          <DashboardEmptyState
            title="No enquiries submitted yet"
            description="When you submit an enquiry on a property, you can follow every step from advisor contact to site visit here."
            action={
              <button
                type="button"
                onClick={() => onSelectTab('explore')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
              >
                Find a Space
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {enquiries.map((lead) => (
              <CustomerEnquiryTrackerCard key={lead.id} lead={lead} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'appointments') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Visit Coordination"
          title="Upcoming Visits"
          subtitle="All property visits are coordinated and confirmed by your Asquid relationship advisor."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">
              No scheduled visits yet. Once your advisor confirms availability with the owner, your visit slot appears here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-xs font-medium text-[#5A687A]">
                    <th className="py-3 px-4">Enquiry</th>
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Date &amp; Slot</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Advisor Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#FAFAF7]">
                      <td className="py-3 px-4 font-mono font-semibold text-[#1155CC]">
                        {apt.enquiryCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-sm text-[#0B1A30]">{apt.propertyTitle}</div>
                        <div className="text-[#5A687A]">{apt.locality}</div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#0B1A30]">
                        <div>{apt.proposedDate}</div>
                        <div className="text-[#5A687A]">{apt.proposedSlot}</div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusChip
                          label={apt.status.replace('_', ' ')}
                          tone={
                            apt.status === 'confirmed'
                              ? 'green'
                              : apt.status === 'cancelled'
                              ? 'red'
                              : 'amber'
                          }
                        />
                      </td>
                      <td className="py-3 px-4 text-[#5A687A]">
                        {apt.ownerNote || 'Managed by Asquid Relationship Desk'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'recent') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Browsing History"
          title="Recently Viewed"
          subtitle="Listings you opened recently across Sikkim & Darjeeling."
        />
        {recentProperties.length === 0 ? (
          <DashboardEmptyState
            title="No recently viewed listings"
            description="Open any listing detail page and it will appear here for quick comparison and follow-up."
            action={
              <button
                type="button"
                onClick={() => onSelectTab('explore')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
              >
                Browse Properties
              </button>
            }
          />
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {recentProperties.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAFAF7]">
                <div className="flex items-center gap-3 min-w-0">
                  <PropertyThumb src={p.imageUrl} alt={p.title} />
                  <div className="min-w-0">
                    <Link
                      to={`/listing/${p.id}`}
                      className="text-sm font-semibold text-[#0B1A30] hover:text-[#1155CC] truncate block"
                    >
                      {p.title}
                    </Link>
                    <div className="text-xs text-[#5A687A]">
                      {p.locality} ·{' '}
                      <span className="font-mono tabular-nums font-medium text-[#0B1A30]">
                        {formatListingRateLine(p.rate, p.cadence)}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppBooking(p)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg shrink-0 cursor-pointer"
                >
                  Enquire Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'notifications') {
    const visibleNotifications =
      notifFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Updates"
          title="Notifications"
          subtitle="Status updates on your enquiries and scheduled property visits."
          action={
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center bg-white border border-[#E4E6E1] rounded-lg p-0.5">
                {(['all', 'unread'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setNotifFilter(mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      notifFilter === mode
                        ? 'bg-[#0B1A30] text-white'
                        : 'text-[#5A687A] hover:text-[#0B1A30]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiMarkNotificationsRead();
                  await refreshWorkspace();
                }}
                className="px-3.5 py-2 text-xs font-semibold text-[#0B1A30] bg-white border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg cursor-pointer whitespace-nowrap"
              >
                Mark all read
              </button>
            </div>
          }
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {visibleNotifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">
              You&apos;re all caught up.
            </div>
          ) : (
            visibleNotifications.map((n) => (
              <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Bell
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      n.read ? 'text-[#5A687A]' : 'text-[#1155CC]'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#0B1A30]">{n.title}</div>
                    <p className="text-xs text-[#5A687A] mt-0.5">{n.body}</p>
                    <div className="text-[11px] font-mono tabular-nums text-[#5A687A] mt-1">
                      {new Date(n.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
                {!n.read && <StatusChip label="Unread" tone="blue" />}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'profile') {
    async function handleSaveProfile(e: FormEvent) {
      e.preventDefault();
      setProfileBusy(true);
      setProfileSaved('');
      try {
        await updateProfile({
          name: profileName.trim(),
          phone: profilePhone.trim(),
          town: profileTown.trim(),
        });
        setProfileSaved('Profile details updated.');
      } catch (err) {
        setProfileSaved(err instanceof Error ? err.message : 'Could not update profile');
      } finally {
        setProfileBusy(false);
      }
    }

    return (
      <div className="space-y-5 max-w-2xl">
        <SectionHeader
          eyebrow="Account"
          title="My Profile"
          subtitle="Your verified customer profile and regional preferences."
        />
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#E4E6E1] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E4E6E1] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1A30]">{actor.name}</h2>
              <p className="text-xs text-[#5A687A] mt-0.5">{actor.title}</p>
            </div>
            <StatusChip
              label={`KYC ${actor.kycStatus || 'verified'}`}
              tone={actor.kycStatus === 'pending' ? 'amber' : 'green'}
            />
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#5A687A]">Email</dt>
              <dd className="font-medium text-[#0B1A30] mt-0.5">{actor.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A687A]">Verification Status</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-[#15803D] mt-0.5">
                <ShieldCheck className="w-4 h-4" />
                Active Verified Member
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E4E6E1]">
            <div>
              <label htmlFor="cust-prof-name" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                Full Name
              </label>
              <input
                id="cust-prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
              />
            </div>
            <div>
              <label htmlFor="cust-prof-phone" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                Phone / WhatsApp
              </label>
              <input
                id="cust-prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm font-mono tabular-nums text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cust-prof-town" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                Preferred Region / Town
              </label>
              <input
                id="cust-prof-town"
                type="text"
                value={profileTown}
                onChange={(e) => setProfileTown(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#15803D]">{profileSaved}</span>
            <button
              type="submit"
              disabled={profileBusy}
              className="px-4 py-2 rounded-lg bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {profileBusy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <ChangePasswordCard />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <SectionHeader
        eyebrow="Concierge Desk"
        title="Help & Support"
        subtitle="Need help with permits, site visits, or a property enquiry? Submit a ticket to Asquid Operations."
      />
      <form
        onSubmit={handleTicketSubmit}
        className="bg-white border border-[#E4E6E1] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1A30]">
          <HelpCircle className="w-4 h-4 text-[#1155CC]" />
          <span>Open a Support Ticket</span>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A687A] mb-1">Subject</label>
          <input
            type="text"
            required
            value={supportSubject}
            onChange={(e) => setSupportSubject(e.target.value)}
            placeholder="e.g., Request reschedule for Namchi visit"
            className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg focus:outline-none focus:border-[#0088FF]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5A687A] mb-1">Details</label>
          <textarea
            rows={3}
            required
            value={supportMessage}
            onChange={(e) => setSupportMessage(e.target.value)}
            placeholder="Describe what you need assistance with..."
            className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg focus:outline-none focus:border-[#0088FF]"
          />
        </div>
        {ticketDone && <p className="text-xs font-medium text-[#15803D]">{ticketDone}</p>}
        <button
          type="submit"
          disabled={ticketBusy}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer transition-colors"
        >
          {ticketBusy ? 'Submitting...' : 'Submit Ticket'}
        </button>
      </form>

      <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
        {tickets.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#5A687A]">No support tickets yet.</div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="p-4 flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-[#5A687A]">{t.id}</div>
                <div className="text-sm font-semibold text-[#0B1A30] mt-0.5">{t.subject}</div>
                <p className="text-xs text-[#5A687A] mt-0.5">{t.message}</p>
              </div>
              <StatusChip
                label={t.status.replace('_', ' ')}
                tone={t.status === 'resolved' ? 'green' : 'amber'}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
