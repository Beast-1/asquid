import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  Heart,
  HelpCircle,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useEcosystem } from '../../context/EcosystemContext';
import { formatListingRateLine } from '../../lib/api';
import {
  apiCreateSupportTicket,
  apiMarkNotificationsRead,
  getRecentlyViewedIds,
} from '../../lib/ecosystemApi';
import {
  CustomerEnquiryTrackerCard,
  KpiTile,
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
  const { actor, workspace, refreshWorkspace } = useEcosystem();

  const [exploreQuery, setExploreQuery] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketDone, setTicketDone] = useState('');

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
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Customer Workspace"
          title={`Welcome back, ${actor.name.split(' ')[0]}`}
          subtitle="Track your active property enquiries, scheduled visits, and shortlisted spaces across Sikkim & Darjeeling."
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiTile
            label="Active enquiries"
            value={activeEnquiriesCount}
            hint="Managed end-to-end by Asquid"
          />
          <KpiTile
            label="Upcoming property visits"
            value={upcomingVisitsCount}
            hint="Escorted & verified slots"
          />
          <KpiTile
            label="Saved properties"
            value={savedProperties.length}
            hint="Synced with shortlist"
          />
          <KpiTile
            label="Recommended properties"
            value={recommended.length}
            hint="Verified Sikkim matches"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#0B1A30]">
                Active Enquiry Progress
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab('enquiries')}
                className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
              >
                View all ({enquiries.length})
              </button>
            </div>
            {enquiries.length > 0 ? (
              <CustomerEnquiryTrackerCard lead={enquiries[0]} compact />
            ) : (
              <div className="bg-white border border-[#E4E6E1] rounded-xl p-6 text-center space-y-3">
                <p className="text-sm text-[#5A687A]">
                  You haven&apos;t submitted any managed enquiries yet.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTab('explore')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
                >
                  Browse Verified Properties
                </button>
              </div>
            )}
          </div>

          <div className="xl:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#0B1A30]">
                Upcoming Visits &amp; Recommendations
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab('appointments')}
                className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
              >
                All visits
              </button>
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
              {appointments.length > 0 ? (
                appointments.slice(0, 2).map((apt) => (
                  <div key={apt.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-mono text-[11px] text-[#1155CC]">{apt.enquiryCode}</div>
                      <div className="text-sm font-semibold text-[#0B1A30] truncate">
                        {apt.propertyTitle}
                      </div>
                      <div className="text-xs text-[#5A687A]">
                        {apt.proposedDate} · {apt.proposedSlot}
                      </div>
                    </div>
                    <StatusChip
                      label={apt.status.replace('_', ' ')}
                      tone={apt.status === 'confirmed' ? 'green' : 'amber'}
                    />
                  </div>
                ))
              ) : (
                <div className="p-4 text-xs text-[#5A687A]">
                  No property visits scheduled yet.
                </div>
              )}

              {recommended.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAFAF7]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0B1A30] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#5A687A]">
                      {item.locality} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatListingRateLine(item.rate, item.cadence)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openWhatsAppBooking(item)}
                    className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enquire Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'explore') {
    const filtered = properties.filter((p) => {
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
          subtitle="Every enquiry goes straight into Asquid's CRM so our advisors verify availability and arrange your visit."
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1A30] bg-white border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg"
            >
              <span>Full Map View</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          }
        />

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#5A687A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={exploreQuery}
            onChange={(e) => setExploreQuery(e.target.value)}
            placeholder="Filter by town, PG, rental, plot..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E4E6E1] rounded-lg focus:outline-none focus:border-[#0088FF]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F3F2EC] relative overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    onClick={() => toggleSaved(item.id)}
                    aria-label={isSaved ? 'Remove from saved' : 'Save property'}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 border border-[#E4E6E1] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${isSaved ? 'fill-[#B4532A] text-[#B4532A]' : 'text-[#0B1A30]'}`}
                    />
                  </button>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A687A]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#0088FF]" />
                        {item.locality}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#0B1A30]">
                        {formatListingRateLine(item.rate, item.cadence)}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-semibold text-[#0B1A30]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#5A687A] mt-0.5 line-clamp-2">{item.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#E4E6E1]">
                    <button
                      type="button"
                      onClick={() => openWhatsAppBooking(item)}
                      className="flex-1 py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg transition-colors cursor-pointer"
                    >
                      Enquire Now
                    </button>
                    <Link
                      to={`/listing/${item.id}`}
                      className="px-3 py-2 text-xs font-medium text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'saved') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Shortlist"
          title="Saved Properties"
          subtitle="Compare shortlisted spaces and click Enquire Now when you are ready for Asquid Operations to check availability."
        />
        {savedProperties.length === 0 ? (
          <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#5A687A]">No properties saved in your shortlist yet.</p>
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
            >
              Explore Properties
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {savedProperties.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-16 h-12 rounded-lg object-cover shrink-0 bg-[#F3F2EC]"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/listing/${item.id}`}
                      className="text-sm font-semibold text-[#0B1A30] hover:text-[#1155CC] truncate block"
                    >
                      {item.title}
                    </Link>
                    <div className="text-xs text-[#5A687A]">
                      {item.locality} ·{' '}
                      <span className="font-mono tabular-nums font-semibold text-[#0B1A30]">
                        {formatListingRateLine(item.rate, item.cadence)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openWhatsAppBooking(item)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg cursor-pointer"
                  >
                    Enquire Now
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSaved(item.id)}
                    className="px-3 py-2 text-xs font-medium text-[#5A687A] hover:text-[#DC2626] border border-[#E4E6E1] rounded-lg cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'enquiries') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="CRM Tracking"
          title="My Enquiries"
          subtitle="Live progress from enquiry receipt to owner availability check, visit scheduling, and deal closure."
        />
        {enquiries.length === 0 ? (
          <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#5A687A]">No enquiries submitted yet.</p>
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
            >
              Find a Space
            </button>
          </div>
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
          title="My Appointments"
          subtitle="All property visits are coordinated by your Asquid relationship advisor."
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
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-[11px] font-mono uppercase tracking-wider text-[#5A687A]">
                    <th className="py-2.5 px-4">Enquiry</th>
                    <th className="py-2.5 px-4">Property</th>
                    <th className="py-2.5 px-4">Date &amp; Slot</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1]">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#FAFAF7]">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1155CC]">
                        {apt.enquiryCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0B1A30]">{apt.propertyTitle}</div>
                        <div className="text-xs text-[#5A687A]">{apt.locality}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0B1A30]">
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
                      <td className="py-3 px-4 text-xs text-[#5A687A]">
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
          <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#5A687A]">
              Open any listing detail page and it will appear here for quick follow-up.
            </p>
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
            >
              Browse Properties
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {recentProperties.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/listing/${p.id}`}
                    className="text-sm font-semibold text-[#0B1A30] hover:text-[#1155CC] truncate block"
                  >
                    {p.title}
                  </Link>
                  <div className="text-xs text-[#5A687A]">
                    {p.locality} · {formatListingRateLine(p.rate, p.cadence)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppBooking(p)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1155CC] rounded-lg shrink-0 cursor-pointer"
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
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Updates"
          title="Notifications"
          subtitle="Status updates on your enquiries and scheduled property visits."
          action={
            <button
              type="button"
              onClick={async () => {
                await apiMarkNotificationsRead();
                await refreshWorkspace();
              }}
              className="px-3.5 py-2 text-xs font-semibold text-[#0B1A30] bg-white border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg cursor-pointer"
            >
              Mark all read
            </button>
          }
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">
              You&apos;re all caught up.
            </div>
          ) : (
            notifications.map((n) => (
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
                  </div>
                </div>
                {!n.read && <StatusChip label="New" tone="blue" />}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'profile') {
    return (
      <div className="space-y-5 max-w-2xl">
        <SectionHeader
          eyebrow="Account"
          title="My Profile"
          subtitle="Prototype customer profile (full login & identity verification can be connected later)."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E6E1] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1A30]">{actor.name}</h2>
              <p className="text-xs text-[#5A687A]">{actor.title}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <ShieldCheck className="w-4 h-4" />
              KYC {actor.kycStatus || 'verified'}
            </span>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#5A687A]">Email</dt>
              <dd className="font-medium text-[#0B1A30] mt-0.5">{actor.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A687A]">Phone</dt>
              <dd className="font-mono text-[#0B1A30] mt-0.5">{actor.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A687A]">Preferred Region</dt>
              <dd className="font-medium text-[#0B1A30] mt-0.5">{actor.town}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A687A]">Account Mode</dt>
              <dd className="font-medium text-[#0B1A30] mt-0.5">Prototype Session</dd>
            </div>
          </dl>
        </div>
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
        className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-4"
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
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer"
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
                <div className="text-sm font-semibold text-[#0B1A30]">{t.subject}</div>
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
