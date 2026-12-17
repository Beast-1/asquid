import { useState, type FormEvent } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatListingRateLine } from '../../lib/api';
import {
  apiMarkNotificationsRead,
  apiOwnerPropertyAction,
  apiOwnerRespondToVisit,
  apiSubmitOwnerProperty,
} from '../../lib/ecosystemApi';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import type { ListingWorkflowType } from '../../types/ecosystem';
import type { SikkimClusterId } from '../../types/property';
import {
  approvalTone,
  ChangePasswordCard,
  DashboardEmptyState,
  KpiTile,
  PropertyThumb,
  SectionHeader,
  StatusChip,
} from './DashboardShared';

export type OwnerTabId =
  | 'overview'
  | 'properties'
  | 'submit'
  | 'status'
  | 'availability'
  | 'visits'
  | 'notifications'
  | 'documents'
  | 'settings';

export function OwnerViews({
  activeTab,
  onSelectTab,
}: {
  activeTab: OwnerTabId;
  onSelectTab: (tab: OwnerTabId) => void;
}) {
  const { actor: maybeActor, workspace, refreshWorkspace, updateProfile } = useEcosystem();
  const { refreshMarketplace } = useMarketplace();
  const [ownerName, setOwnerName] = useState(maybeActor?.name ?? '');
  const [ownerPhone, setOwnerPhone] = useState(maybeActor?.phone ?? '');
  const [ownerTown, setOwnerTown] = useState(maybeActor?.town ?? '');
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState('');

  if (!maybeActor) return null;
  const actor = maybeActor;

  const ownerData = workspace?.ownerData;
  const propRows = ownerData?.properties ?? [];
  const visitRequests = ownerData?.visitRequests ?? [];
  const metrics = ownerData?.metrics ?? {
    totalSubmitted: 0,
    activeCount: 0,
    pendingVerificationCount: 0,
    inactiveOrClosedCount: 0,
    totalEnquiriesAggregate: 0,
    upcomingVisitsCount: 0,
  };
  const notifications = workspace?.notifications ?? [];

  // Submit New Property state
  const [title, setTitle] = useState('');
  const [locality, setLocality] = useState('Gangtok (Deorali)');
  const [clusterId, setClusterId] = useState<SikkimClusterId>('east-sikkim');
  const [listingType, setListingType] = useState<ListingWorkflowType>('rental');
  const [rate, setRate] = useState('18000');
  const [deposit, setDeposit] = useState('18000');
  const [capacityLabel, setCapacityLabel] = useState('2 BHK · Furnished');
  const [description, setDescription] = useState('');
  const [docReference, setDocReference] = useState('');
  // PG specialized fields
  const [pgRoomType, setPgRoomType] = useState('Twin Sharing & Single Desk');
  const [pgTotalBeds, setPgTotalBeds] = useState('10');
  const [pgFoodIncluded, setPgFoodIncluded] = useState(true);
  const [pgGenderPreference, setPgGenderPreference] = useState<'Co-living' | 'Boys' | 'Girls'>('Co-living');
  // Sale specialized fields
  const [saleOwnershipType, setSaleOwnershipType] = useState<
    'Freehold' | 'Sikkim Subject / Parja' | 'Leasehold'
  >('Sikkim Subject / Parja');
  const [plotSizeLabel, setPlotSizeLabel] = useState('5.0 Decimals');

  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');
  const [submitErr, setSubmitErr] = useState('');
  const [editDrafts, setEditDrafts] = useState<Record<string, string>>({});
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  async function handleSubmitProperty(e: FormEvent) {
    e.preventDefault();
    setSubmitErr('');
    setSubmitMsg('');
    setSubmitBusy(true);
    try {
      await apiSubmitOwnerProperty({
        title: title.trim(),
        locality,
        clusterId,
        listingType,
        rate: Number(rate),
        securityDeposit: Number(deposit || 0),
        capacityLabel,
        description,
        docReference,
        pgRoomType,
        pgTotalBeds: Number(pgTotalBeds || 8),
        pgFoodIncluded,
        pgGenderPreference,
        saleOwnershipType,
        plotSizeLabel,
      });
      setTitle('');
      setDescription('');
      setDocReference('');
      setSubmitMsg(
        'Property submitted to Asquid Operations! A verification agent will inspect KYC & documents before publishing.'
      );
      await refreshWorkspace();
      refreshMarketplace();
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitBusy(false);
    }
  }

  async function handleBedDelta(
    propertyId: string,
    currentOccupied: number,
    totalBeds: number,
    delta: number
  ) {
    setActionBusyId(propertyId);
    try {
      const next = Math.min(totalBeds, Math.max(0, currentOccupied + delta));
      await apiOwnerPropertyAction(propertyId, {
        action: 'update_pg_beds',
        occupiedBeds: next,
        totalBeds,
      });
      await refreshWorkspace();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleStatusRequest(
    propertyId: string,
    requestedStatus: 'Occupied' | 'Active' | 'Rented / Sold' | 'Remove Listing'
  ) {
    setActionBusyId(propertyId);
    try {
      await apiOwnerPropertyAction(propertyId, {
        action: requestedStatus === 'Remove Listing' ? 'request_removal' : 'request_status_change',
        requestedStatus,
      });
      await refreshWorkspace();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleEditRequest(propertyId: string) {
    const editSummary = (editDrafts[propertyId] || '').trim();
    if (editSummary.length < 4) return;
    setActionBusyId(propertyId);
    try {
      await apiOwnerPropertyAction(propertyId, {
        action: 'request_edit',
        editSummary,
      });
      setEditDrafts((prev) => ({ ...prev, [propertyId]: '' }));
      await refreshWorkspace();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleVisitDecision(aptId: string, decision: 'confirm' | 'reschedule') {
    setActionBusyId(aptId);
    try {
      await apiOwnerRespondToVisit(
        aptId,
        decision,
        decision === 'confirm'
          ? 'Slot confirmed by owner. Caretaker will open gate.'
          : 'Please propose an afternoon slot via Asquid Operations.'
      );
      await refreshWorkspace();
    } finally {
      setActionBusyId(null);
    }
  }

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Owner Inventory & PG Console"
          title={`Portfolio Control · ${actor.name}`}
          subtitle="Manage submitted listings, PG bed availability, and coordinated visit slots. Customer contact data remains private inside Asquid CRM."
          action={
            <button
              type="button"
              onClick={() => onSelectTab('submit')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Submit New Property</span>
            </button>
          }
        />

        {/* 6 Owner KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <KpiTile
            label="Total properties submitted"
            value={metrics.totalSubmitted}
            icon={<Building2 className="w-4 h-4" />}
          />
          <KpiTile
            label="Active properties"
            value={metrics.activeCount}
            hint="Live on public marketplace"
            accent="green"
            icon={<CheckCircle2 className="w-4 h-4" />}
          />
          <KpiTile
            label="Pending verification"
            value={metrics.pendingVerificationCount}
            hint="In Verification / Admin review"
            accent="amber"
            icon={<Clock className="w-4 h-4" />}
          />
          <KpiTile
            label="Inactive / rented / sold"
            value={metrics.inactiveOrClosedCount}
            hint="Paused or closed inventory"
          />
          <KpiTile
            label="Total property enquiries"
            value={metrics.totalEnquiriesAggregate}
            hint="Aggregate count · Managed by Asquid"
            accent="blue"
            icon={<MessageSquare className="w-4 h-4" />}
          />
          <KpiTile
            label="Upcoming visits"
            value={metrics.upcomingVisitsCount}
            hint="Coordinated visit slots"
            icon={<Calendar className="w-4 h-4" />}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Visit Requests + Portfolio Snapshot */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Visit Requests
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('visits')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  Manage all
                </button>
              </div>
              {visitRequests.length === 0 ? (
                <div className="p-6 text-xs text-[#5A687A]">No visit requests queued yet.</div>
              ) : (
                <div className="divide-y divide-[#E4E6E1]">
                  {visitRequests.map((vr) => (
                    <div
                      key={vr.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#1155CC]">
                            {vr.enquiryCode}
                          </span>
                          <StatusChip
                            label={vr.status.replace('_', ' ')}
                            tone={vr.status === 'confirmed' ? 'green' : 'amber'}
                          />
                        </div>
                        <div className="text-sm font-semibold text-[#0B1A30] mt-1 truncate">
                          {vr.propertyTitle}
                        </div>
                        <div className="text-xs text-[#5A687A] font-mono tabular-nums mt-0.5">
                          {vr.proposedDate} · {vr.proposedSlot}
                        </div>
                      </div>

                      {vr.status === 'pending_owner' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={actionBusyId === vr.id}
                            onClick={() => handleVisitDecision(vr.id, 'confirm')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                          >
                            Confirm Slot
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === vr.id}
                            onClick={() => handleVisitDecision(vr.id, 'reschedule')}
                            className="px-3 py-1.5 text-xs font-medium text-[#0B1A30] border border-[#E4E6E1] hover:border-[#D97706] rounded-lg cursor-pointer"
                          >
                            Reschedule
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Submitted Listings
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('properties')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  All listings ({propRows.length})
                </button>
              </div>
              {propRows.length === 0 ? (
                <div className="p-6 text-xs text-[#5A687A]">
                  Submit your first property to begin verification.
                </div>
              ) : (
                <div className="divide-y divide-[#E4E6E1]">
                  {propRows.slice(0, 4).map(({ property, aggregateEnquiriesCount }) => (
                    <div
                      key={property.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAFAF7]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PropertyThumb src={property.imageUrl} alt={property.title} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0B1A30] truncate">
                            {property.title}
                          </div>
                          <div className="text-xs text-[#5A687A]">
                            {property.locality} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatListingRateLine(property.rate, property.cadence)}
                            </span>{' '}
                            · {aggregateEnquiriesCount} enquiries
                          </div>
                        </div>
                      </div>
                      <StatusChip
                        label={property.approvalStatus.replace(/_/g, ' ')}
                        tone={approvalTone(property.approvalStatus)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Privacy Boundary & Document Readiness */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1A30]">
                <Lock className="w-4 h-4 text-[#1155CC]" />
                <span>Owner Data Boundary</span>
              </div>
              <p className="text-xs text-[#5A687A] leading-relaxed">
                Owners control property inventory, PG bed occupancy, and visit confirmations—without access to the customer database, customer phone numbers, or internal agent notes.
              </p>
              <ul className="space-y-2 text-xs text-[#334155] border-t border-[#E4E6E1] pt-3">
                <li className="flex justify-between">
                  <span>Submit / Upload Media</span>
                  <strong className="text-[#15803D]">Allowed</strong>
                </li>
                <li className="flex justify-between">
                  <span>Edit Details / Availability</span>
                  <strong className="text-[#B45309]">Subject to approval</strong>
                </li>
                <li className="flex justify-between">
                  <span>Mark Rented / Sold / Remove</span>
                  <strong className="text-[#B45309]">Request change</strong>
                </li>
                <li className="flex justify-between">
                  <span>Customer Phone / CRM Notes</span>
                  <strong className="text-[#B91C1C]">Restricted</strong>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                  Document Verification
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('documents')}
                  className="text-xs font-semibold text-[#1155CC] hover:underline cursor-pointer"
                >
                  Inspect all
                </button>
              </div>
              <div className="divide-y divide-[#E4E6E1]">
                {propRows.slice(0, 3).map(({ property }) => (
                  <div key={property.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0B1A30] truncate">
                        {property.title}
                      </div>
                      <div className="text-[11px] font-mono text-[#5A687A] truncate mt-0.5">
                        {property.verification.docReference}
                      </div>
                    </div>
                    <StatusChip
                      label={`Docs ${property.verification.ownershipDocStatus}`}
                      tone={property.verification.ownershipDocStatus === 'verified' ? 'green' : 'amber'}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'submit') {
    return (
      <div className="space-y-5 max-w-3xl">
        <SectionHeader
          eyebrow="Onboarding"
          title="Submit New Property"
          subtitle="Listings enter Asquid Verification first before becoming publicly discoverable on the marketplace."
        />

        <form
          onSubmit={handleSubmitProperty}
          className="bg-white border border-[#E4E6E1] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <label className="block text-xs font-semibold text-[#0B1A30] mb-2">
              Property Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'rental', label: 'Rental / Flat' },
                  { id: 'pg', label: 'PG / Co-living' },
                  { id: 'stay', label: 'Homestay / Stay' },
                  { id: 'sale', label: 'Plot / Sale' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setListingType(opt.id)}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    listingType === opt.id
                      ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                      : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1] hover:border-[#0088FF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5A687A] mb-1">
                Listing Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 2 BHK Sunlit Floor · Upper Tadong"
                className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A687A] mb-1">Region Cluster</label>
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value as SikkimClusterId)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
              >
                {SIKKIM_CLUSTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A687A] mb-1">Town / Locality</label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
              >
                {SIKKIM_CLUSTERS.flatMap((c) => c.localities).map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A687A] mb-1">
                {listingType === 'sale'
                  ? 'Asking Price (₹) *'
                  : listingType === 'stay'
                  ? 'Nightly Tariff (₹) *'
                  : 'Monthly Rent (₹) *'}
              </label>
              <input
                type="number"
                required
                min={500}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A687A] mb-1">
                {listingType === 'sale' ? 'Plot Size / Area' : 'Security Deposit (₹)'}
              </label>
              {listingType === 'sale' ? (
                <input
                  type="text"
                  value={plotSizeLabel}
                  onChange={(e) => setPlotSizeLabel(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                />
              ) : (
                <input
                  type="number"
                  min={0}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                />
              )}
            </div>
          </div>

          {listingType === 'pg' && (
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E4E6E1] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#5A687A] mb-1">PG Room Type</label>
                <input
                  type="text"
                  value={pgRoomType}
                  onChange={(e) => setPgRoomType(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A687A] mb-1">Total Bed Count</label>
                <input
                  type="number"
                  min={1}
                  value={pgTotalBeds}
                  onChange={(e) => setPgTotalBeds(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#E4E6E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A687A] mb-1">
                  Gender Preference
                </label>
                <select
                  value={pgGenderPreference}
                  onChange={(e) =>
                    setPgGenderPreference(e.target.value as 'Co-living' | 'Boys' | 'Girls')
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6E1] rounded-lg"
                >
                  <option value="Co-living">Co-living</option>
                  <option value="Boys">Boys</option>
                  <option value="Girls">Girls</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-[#0B1A30] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pgFoodIncluded}
                  onChange={(e) => setPgFoodIncluded(e.target.checked)}
                />
                <span>Home-cooked meals included</span>
              </label>
            </div>
          )}

          {listingType === 'sale' && (
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E4E6E1] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#5A687A] mb-1">
                  Ownership Type
                </label>
                <select
                  value={saleOwnershipType}
                  onChange={(e) =>
                    setSaleOwnershipType(
                      e.target.value as 'Freehold' | 'Sikkim Subject / Parja' | 'Leasehold'
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6E1] rounded-lg"
                >
                  <option value="Sikkim Subject / Parja">Sikkim Subject / Parja</option>
                  <option value="Freehold">Freehold</option>
                  <option value="Leasehold">Leasehold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A687A] mb-1">
                  Capacity / Highlights
                </label>
                <input
                  type="text"
                  value={capacityLabel}
                  onChange={(e) => setCapacityLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6E1] rounded-lg"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#5A687A] mb-1">
              Ownership / Authorization Document Ref
            </label>
            <input
              type="text"
              value={docReference}
              onChange={(e) => setDocReference(e.target.value)}
              placeholder="e.g., Electricity Bill / Trade License / Parja Ref #"
              className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A687A] mb-1">Property Notes</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Road access, sunlight, water supply, nearby campus or landmark..."
              className="w-full px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
            />
          </div>

          {submitErr && <p className="text-xs font-medium text-[#B91C1C]">{submitErr}</p>}
          {submitMsg && (
            <div className="p-3 rounded-lg bg-[#16A34A]/10 border border-[#16A34A]/25 text-xs font-medium text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{submitMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitBusy}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer transition-colors"
          >
            {submitBusy ? 'Submitting to Verification Queue...' : 'Submit Property for Verification'}
          </button>
        </form>
      </div>
    );
  }

  if (activeTab === 'properties' || activeTab === 'status') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Inventory"
          title={activeTab === 'status' ? 'Verification Status & Reapproval' : 'My Properties'}
          subtitle="Edits and rented/sold changes are reviewed by Asquid Operations to maintain verified accuracy."
          action={
            <button
              type="button"
              onClick={() => onSelectTab('submit')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Property</span>
            </button>
          }
        />

        {propRows.length === 0 ? (
          <DashboardEmptyState
            title="No properties submitted yet"
            description="Add a homestay, monthly rental, PG, or plot to begin verification."
            action={
              <button
                type="button"
                onClick={() => onSelectTab('submit')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
              >
                Submit Property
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
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">Approval Status</th>
                    <th className="py-3 px-4 text-right">Enquiries</th>
                    <th className="py-3 px-4">Owner Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {propRows.map(({ property, aggregateEnquiriesCount }) => (
                    <tr key={property.id} className="hover:bg-[#FAFAF7] align-top">
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-3">
                          <PropertyThumb src={property.imageUrl} alt={property.title} />
                          <div>
                            <div className="font-semibold text-sm text-[#0B1A30]">
                              {property.title}
                            </div>
                            <div className="text-[#5A687A]">{property.locality}</div>
                            {property.pendingEditSummary && (
                              <div className="mt-1 text-[11px] text-[#B45309]">
                                Pending edit: {property.pendingEditSummary}
                              </div>
                            )}
                            {property.pendingStatusRequest && (
                              <div className="mt-1 text-[11px] text-[#1155CC]">
                                Requested: {property.pendingStatusRequest}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 uppercase font-mono text-[#5A687A]">
                        {property.listingType}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#0B1A30]">
                        {formatListingRateLine(property.rate, property.cadence)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusChip
                          label={property.approvalStatus.replace(/_/g, ' ')}
                          tone={approvalTone(property.approvalStatus)}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1A30]">
                        {aggregateEnquiriesCount}
                      </td>
                      <td className="py-3.5 px-4 space-y-2 min-w-[235px]">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={actionBusyId === property.id}
                            onClick={() => handleStatusRequest(property.id, 'Rented / Sold')}
                            className="px-2.5 py-1 text-[11px] font-medium border border-[#E4E6E1] hover:border-[#0088FF] rounded-md cursor-pointer bg-white"
                          >
                            Request Rented/Sold
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === property.id}
                            onClick={() => handleStatusRequest(property.id, 'Remove Listing')}
                            className="px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] border border-[#E4E6E1] hover:border-[#DC2626] rounded-md cursor-pointer bg-white"
                          >
                            Request Removal
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={editDrafts[property.id] || ''}
                            onChange={(e) =>
                              setEditDrafts((prev) => ({ ...prev, [property.id]: e.target.value }))
                            }
                            placeholder="Request detail edit..."
                            className="flex-1 px-2.5 py-1 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                          />
                          <button
                            type="button"
                            disabled={actionBusyId === property.id}
                            onClick={() => handleEditRequest(property.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold bg-[#0B1A30] text-white rounded-md cursor-pointer"
                          >
                            Send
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

  if (activeTab === 'availability') {
    const pgListings = propRows.filter((r) => r.property.pgDetails);
    const otherListings = propRows.filter((r) => !r.property.pgDetails);

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="PG & Unit Control"
          title="Availability Management"
          subtitle="Update live PG bed counts or request availability updates for rental floors and plots."
        />

        {pgListings.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B1A30]">
              PG &amp; Co-living Bed Availability
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pgListings.map(({ property }) => {
                const pg = property.pgDetails!;
                const vacant = Math.max(0, pg.totalBeds - pg.occupiedBeds);
                const occupancyPct = Math.round(
                  (pg.occupiedBeds / Math.max(1, pg.totalBeds)) * 100
                );
                return (
                  <div
                    key={property.id}
                    className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#0B1A30]">
                          {property.title}
                        </h3>
                        <p className="text-xs text-[#5A687A] mt-0.5">
                          {pg.roomType} · {pg.genderPreference} ·{' '}
                          {pg.foodIncluded ? 'Meals Included' : 'Self-Cook'}
                        </p>
                      </div>
                      <StatusChip
                        label={`${vacant} beds vacant`}
                        tone={vacant > 0 ? 'green' : 'amber'}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5A687A]">
                        <span>Occupancy</span>
                        <span className="font-mono tabular-nums font-semibold text-[#0B1A30]">
                          {pg.occupiedBeds}/{pg.totalBeds} beds ({occupancyPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3F2EC] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1155CC] transition-all duration-200"
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E4E6E1] pt-3">
                      <span className="text-xs text-[#5A687A]">Adjust occupied count</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusyId === property.id || pg.occupiedBeds <= 0}
                          onClick={() =>
                            handleBedDelta(property.id, pg.occupiedBeds, pg.totalBeds, -1)
                          }
                          className="px-3 py-1.5 text-xs font-semibold border border-[#E4E6E1] rounded-lg hover:border-[#0088FF] cursor-pointer disabled:opacity-40"
                        >
                          -1 Bed
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === property.id || pg.occupiedBeds >= pg.totalBeds}
                          onClick={() =>
                            handleBedDelta(property.id, pg.occupiedBeds, pg.totalBeds, 1)
                          }
                          className="px-3 py-1.5 text-xs font-semibold bg-[#0B1A30] text-white rounded-lg cursor-pointer disabled:opacity-40"
                        >
                          +1 Bed
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[#0B1A30]">
            Rentals, Stays &amp; Sales Availability
          </h2>
          <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {otherListings.map(({ property }) => (
              <div
                key={property.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PropertyThumb src={property.imageUrl} alt={property.title} />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1A30] truncate">
                      {property.title}
                    </div>
                    <div className="text-xs text-[#5A687A]">
                      Status: <strong className="text-[#0B1A30]">{property.status}</strong> ·{' '}
                      {property.pendingStatusRequest
                        ? `Pending request: ${property.pendingStatusRequest}`
                        : 'Confirmed'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={actionBusyId === property.id}
                    onClick={() => handleStatusRequest(property.id, 'Active')}
                    className="px-3 py-1.5 text-xs font-medium border border-[#E4E6E1] rounded-lg hover:border-[#16A34A] cursor-pointer"
                  >
                    Mark Available
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === property.id}
                    onClick={() => handleStatusRequest(property.id, 'Occupied')}
                    className="px-3 py-1.5 text-xs font-medium border border-[#E4E6E1] rounded-lg hover:border-[#D97706] cursor-pointer"
                  >
                    Request Pause / Occupied
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'visits') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Coordinated Visits"
          title="Visit Requests"
          subtitle="View proposed dates, time slots, and properties without receiving private customer phone numbers."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          {visitRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">
              No visit requests scheduled for your properties yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-xs font-medium text-[#5A687A]">
                    <th className="py-3 px-4">Ref</th>
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Proposed Date &amp; Slot</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {visitRequests.map((vr) => (
                    <tr key={vr.id} className="hover:bg-[#FAFAF7]">
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#1155CC]">
                        {vr.enquiryCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-sm text-[#0B1A30]">
                          {vr.propertyTitle}
                        </div>
                        <div className="text-[#5A687A]">{vr.locality}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#0B1A30]">
                        {vr.proposedDate} · {vr.proposedSlot}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusChip
                          label={vr.status.replace('_', ' ')}
                          tone={vr.status === 'confirmed' ? 'green' : 'amber'}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        {vr.status === 'pending_owner' ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={actionBusyId === vr.id}
                              onClick={() => handleVisitDecision(vr.id, 'confirm')}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={actionBusyId === vr.id}
                              onClick={() => handleVisitDecision(vr.id, 'reschedule')}
                              className="px-3 py-1.5 text-xs font-medium border border-[#E4E6E1] rounded-lg cursor-pointer"
                            >
                              Reschedule
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#5A687A]">
                            <CalendarCheck2 className="w-3.5 h-3.5 text-[#16A34A]" />
                            {vr.ownerNote || 'Responded'}
                          </span>
                        )}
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

  if (activeTab === 'notifications') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Updates"
          title="Owner Notifications"
          action={
            <button
              type="button"
              onClick={async () => {
                await apiMarkNotificationsRead();
                await refreshWorkspace();
              }}
              className="px-3.5 py-2 text-xs font-semibold bg-white border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg cursor-pointer"
            >
              Mark all read
            </button>
          }
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">No new notifications.</div>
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
                {!n.read && <StatusChip label="Unread" tone="blue" />}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'documents') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="KYC & Ownership"
          title="Documents & Verification"
          subtitle="Verification status for your Aadhaar KYC, Sikkim trade licenses, and property ownership records."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-xs font-medium text-[#5A687A]">
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Document Ref</th>
                  <th className="py-3 px-4">Owner KYC</th>
                  <th className="py-3 px-4">Address Check</th>
                  <th className="py-3 px-4">Deed / License</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1] text-xs">
                {propRows.map(({ property }) => (
                  <tr key={property.id} className="hover:bg-[#FAFAF7]">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-sm text-[#0B1A30]">{property.title}</div>
                      <div className="text-[#5A687A] mt-0.5">
                        {property.verification.verificationNotes}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#0B1A30]">
                      <span className="inline-flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5 text-[#1155CC]" />
                        {property.verification.docReference}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusChip
                        label={property.verification.ownerKycStatus}
                        tone={property.verification.ownerKycStatus === 'verified' ? 'green' : 'amber'}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusChip
                        label={property.verification.addressVerified ? 'Verified' : 'Pending'}
                        tone={property.verification.addressVerified ? 'green' : 'amber'}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusChip
                        label={property.verification.ownershipDocStatus}
                        tone={
                          property.verification.ownershipDocStatus === 'verified' ? 'green' : 'amber'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSettingsBusy(true);
    setSettingsSaved('');
    try {
      await updateProfile({
        name: ownerName.trim(),
        phone: ownerPhone.trim(),
        town: ownerTown.trim(),
      });
      setSettingsSaved('Account settings updated.');
    } catch (err) {
      setSettingsSaved(err instanceof Error ? err.message : 'Could not update settings');
    } finally {
      setSettingsBusy(false);
    }
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <SectionHeader
        eyebrow="Account"
        title="Account Settings"
        subtitle="Owner custodian profile and verified contact preferences."
      />
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#E4E6E1] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#E4E6E1] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0B1A30]">{actor.name}</h2>
            <p className="text-xs text-[#5A687A] mt-0.5">{actor.title}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
            <ShieldCheck className="w-4 h-4" />
            {actor.kycStatus === 'pending' ? 'KYC Pending Review' : 'Verified Custodian'}
          </span>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-[#5A687A]">Email</dt>
            <dd className="font-medium text-[#0B1A30] mt-0.5">{actor.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#5A687A]">Contact Visibility</dt>
            <dd className="text-xs text-[#5A687A] mt-0.5">Hidden from public buyers &amp; tenants</dd>
          </div>
        </dl>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E4E6E1]">
          <div>
            <label htmlFor="own-prof-name" className="block text-xs font-semibold text-[#0B1A30] mb-1">
              Custodian Name
            </label>
            <input
              id="own-prof-name"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
            />
          </div>
          <div>
            <label htmlFor="own-prof-phone" className="block text-xs font-semibold text-[#0B1A30] mb-1">
              Phone / WhatsApp
            </label>
            <input
              id="own-prof-phone"
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm font-mono tabular-nums text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="own-prof-town" className="block text-xs font-semibold text-[#0B1A30] mb-1">
              Primary Hub
            </label>
            <input
              id="own-prof-town"
              type="text"
              value={ownerTown}
              onChange={(e) => setOwnerTown(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#15803D]">{settingsSaved}</span>
          <button
            type="submit"
            disabled={settingsBusy}
            className="px-4 py-2 rounded-lg bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {settingsBusy ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <ChangePasswordCard />
    </div>
  );
}
