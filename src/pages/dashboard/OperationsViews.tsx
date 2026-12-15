import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  PhoneCall,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR, formatListingRateLine } from '../../lib/api';
import {
  apiAddLeadNote,
  apiAssignLead,
  apiAssignVerification,
  apiScheduleVisit,
  apiUpdateDealPayment,
  apiUpdateLeadStage,
  apiUpdateSupportTicket,
  apiVerifyPropertyAction,
} from '../../lib/ecosystemApi';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import { CATEGORY_LABELS, type PropertyCategory } from '../../types/property';
import {
  STAGE_LABELS,
  type CrmEnquiryLead,
  type CrmLeadStage,
  type EcosystemUser,
  type ManagedProperty,
  type SupportTicket,
} from '../../types/ecosystem';
import {
  approvalTone,
  KpiTile,
  SectionHeader,
  stageTone,
  StatusChip,
  TWO_PERSON_OPERATING_SPLIT,
} from './DashboardShared';

const CRM_STAGES: CrmLeadStage[] = [
  'enquiry_received',
  'agent_contacted',
  'owner_availability_check',
  'options_sent',
  'visit_scheduled',
  'negotiation',
  'closed_won',
  'closed_lost',
];

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}

function getPartnerRoleTag(u: EcosystemUser): string {
  return u.role === 'admin'
    ? 'Partner A · Supply, Verification & Revenue'
    : 'Partner B · Client CRM, Visits & Support';
}

export function OperationsViews({
  activeTab,
  onSelectTab,
}: {
  activeTab: string;
  onSelectTab?: (tabId: string) => void;
}) {
  const { actor, availableUsers, workspace, refreshWorkspace } = useEcosystem();
  const { refreshMarketplace } = useMarketplace();

  const ops = workspace?.opsData;
  const properties = ops?.properties ?? [];
  const leads = ops?.leads ?? [];
  const appointments = ops?.appointments ?? [];
  const deals = ops?.deals ?? [];
  const auditLogs = ops?.auditLogs ?? [];
  const customers = ops?.customers ?? [];
  const owners = ops?.owners ?? [];
  const reports = ops?.reports ?? [];
  const tickets = workspace?.supportTickets ?? [];

  // Two-person team (always resolved cleanly from workspace or demo users)
  const twoPersonTeam = useMemo(() => {
    const pool = (ops?.agents?.length ? ops.agents : availableUsers).filter(
      (u) => u.role === 'admin' || u.role === 'ops_manager'
    );
    const partnerA = pool.find((u) => u.role === 'admin') ?? availableUsers.find((u) => u.role === 'admin')!;
    const partnerB =
      pool.find((u) => u.role === 'ops_manager') ??
      availableUsers.find((u) => u.role === 'ops_manager')!;
    return { partnerA, partnerB, list: [partnerA, partnerB].filter(Boolean) };
  }, [ops?.agents, availableUsers]);

  // Interactive UI states
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteKind, setNoteKind] = useState<'call' | 'message' | 'note'>('call');
  const [noteText, setNoteText] = useState('');
  const [matchPropId, setMatchPropId] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-18');
  const [visitSlot, setVisitSlot] = useState('11:00 AM – 11:45 AM');
  const [rejectionInputs, setRejectionInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters across tabs
  const [splitLaneFilter, setSplitLaneFilter] = useState<'all' | 'partner_a' | 'partner_b'>('all');
  const [splitSearch, setSplitSearch] = useState('');

  const [crmViewMode, setCrmViewMode] = useState<'pipeline' | 'visits'>(
    activeTab === 'appointments' ? 'visits' : 'pipeline'
  );
  const [crmOwnerFilter, setCrmOwnerFilter] = useState<'all' | 'mine' | 'partner_a' | 'partner_b'>('all');
  const [crmStageFilter, setCrmStageFilter] = useState<'open' | 'all' | 'closed'>('open');
  const [crmQuery, setCrmQuery] = useState('');

  const [invFilter, setInvFilter] = useState<
    'attention' | 'all' | 'rental' | 'pg' | 'sale'
  >(activeTab === 'all_properties' ? 'all' : 'attention');
  const [invQuery, setInvQuery] = useState('');

  const [dirSubTab, setDirSubTab] = useState<'tickets' | 'reports' | 'customers' | 'owners'>(
    activeTab === 'reports'
      ? 'reports'
      : activeTab === 'customers'
      ? 'customers'
      : activeTab === 'property_owners'
      ? 'owners'
      : 'tickets'
  );
  const [dirQuery, setDirQuery] = useState('');

  const [govSubTab, setGovSubTab] = useState<'division' | 'audit' | 'clusters'>(
    activeTab === 'activity_log'
      ? 'audit'
      : activeTab === 'locations' || activeTab === 'categories'
      ? 'clusters'
      : 'division'
  );
  const [auditQuery, setAuditQuery] = useState('');

  const selectedLead: CrmEnquiryLead | null =
    leads.find((l) => l.id === selectedLeadId) ?? leads[0] ?? null;

  // Derived Workload Metrics for Partner A vs Partner B
  const workload = useMemo(() => {
    const pA = twoPersonTeam.partnerA;
    const pB = twoPersonTeam.partnerB;

    const pendingProps = properties.filter(
      (p) =>
        p.approvalStatus === 'pending_verification' ||
        p.approvalStatus === 'pending_admin_approval' ||
        p.approvalStatus === 'changes_requested' ||
        Boolean(p.pendingStatusRequest)
    );
    const openLeads = leads.filter(
      (l) => l.stage !== 'closed_won' && l.stage !== 'closed_lost'
    );
    const activeVisits = appointments.filter(
      (a) => a.status === 'pending_owner' || a.status === 'confirmed' || a.status === 'rescheduled'
    );
    const openTickets = tickets.filter((t) => t.status !== 'resolved');

    const pAVerifications = pendingProps.filter(
      (p) => !p.verification.assignedToId || p.verification.assignedToId === pA?.id
    );
    const pBVerifications = pendingProps.filter(
      (p) => pB && p.verification.assignedToId === pB.id
    );

    const pALeads = openLeads.filter((l) => pA && l.assignedAgentId === pA.id);
    const pBLeads = openLeads.filter(
      (l) => !l.assignedAgentId || (pB && l.assignedAgentId === pB.id)
    );

    const pATickets = openTickets.filter((t) => pA && t.assignedToId === pA.id);
    const pBTickets = openTickets.filter((t) => !t.assignedToId || (pB && t.assignedToId === pB.id));

    const pATotal = pAVerifications.length + pALeads.length + pATickets.length;
    const pBTotal = pBVerifications.length + pBLeads.length + pBTickets.length;
    const combined = Math.max(1, pATotal + pBTotal);

    return {
      pendingProps,
      openLeads,
      activeVisits,
      openTickets,
      pAVerifications,
      pBVerifications,
      pALeads,
      pBLeads,
      pATickets,
      pBTickets,
      pATotal,
      pBTotal,
      pASharePct: Math.round((pATotal / combined) * 100),
      pBSharePct: Math.round((pBTotal / combined) * 100),
    };
  }, [twoPersonTeam, properties, leads, appointments, tickets]);

  // Action Handlers
  async function handleAssignLead(leadId: string, agentId: string) {
    setBusyId(leadId);
    try {
      await apiAssignLead(leadId, agentId);
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAssignVerification(propertyId: string, operatorId: string) {
    setBusyId(propertyId);
    try {
      await apiAssignVerification(propertyId, operatorId);
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleStageUpdate(
    leadId: string,
    stage: CrmLeadStage,
    extra?: { matchPropertyId?: string; internalNote?: string }
  ) {
    setBusyId(leadId);
    try {
      await apiUpdateLeadStage(leadId, { stage, ...extra });
      await refreshWorkspace();
      refreshMarketplace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    setBusyId(selectedLead.id);
    try {
      await apiAddLeadNote(selectedLead.id, noteKind, noteText.trim());
      setNoteText('');
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleScheduleVisit(e: FormEvent) {
    e.preventDefault();
    if (!selectedLead) return;
    setBusyId(selectedLead.id);
    try {
      await apiScheduleVisit({
        leadId: selectedLead.id,
        propertyId: matchPropId || selectedLead.propertyId,
        proposedDate: visitDate,
        proposedSlot: visitSlot,
        agentNote: `Coordinated by ${actor.name}`,
      });
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleVerificationDecision(
    prop: ManagedProperty,
    decision:
      | 'approve_verification'
      | 'admin_publish'
      | 'request_changes'
      | 'reject'
      | 'suspend'
      | 'approve_status_request'
  ) {
    setBusyId(prop.id);
    try {
      await apiVerifyPropertyAction(prop.id, {
        decision,
        ownerKycStatus: decision === 'reject' ? 'rejected' : 'verified',
        addressVerified: decision !== 'reject',
        ownershipDocStatus: decision === 'reject' ? 'rejected' : 'verified',
        rejectionReason: rejectionInputs[prop.id] || undefined,
      });
      await refreshWorkspace();
      refreshMarketplace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleTicketStatus(ticketId: string, status: SupportTicket['status']) {
    setBusyId(ticketId);
    try {
      await apiUpdateSupportTicket(ticketId, { status });
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  const navigate = (tab: string) => {
    if (onSelectTab) onSelectTab(tab);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. TWO-PERSON TASK SPLIT & HANDOFF BOARD
  // ─────────────────────────────────────────────────────────────────────────────
  if (activeTab === 'task_split') {
    const pA = twoPersonTeam.partnerA;
    const pB = twoPersonTeam.partnerB;
    const q = splitSearch.trim().toLowerCase();

    const matchesQuery = (text: string) => !q || text.toLowerCase().includes(q);

    const pAItems = [
      ...workload.pAVerifications.map((prop) => ({
        kind: 'verification' as const,
        id: prop.id,
        code: prop.listingType.toUpperCase(),
        title: prop.title,
        meta: `${prop.locality} · Owner: ${prop.host.name} · ${prop.verification.docReference}`,
        statusLabel: prop.approvalStatus.replace(/_/g, ' '),
        tone: approvalTone(prop.approvalStatus),
        prop,
      })),
      ...workload.pALeads.map((lead) => ({
        kind: 'lead' as const,
        id: lead.id,
        code: lead.enquiryCode,
        title: lead.propertyTitle,
        meta: `${lead.customerName || 'Client'} · ${lead.locality} · ${lead.inquiryType}`,
        statusLabel: STAGE_LABELS[lead.stage],
        tone: stageTone(lead.stage),
        lead,
      })),
    ].filter((i) => matchesQuery(`${i.code} ${i.title} ${i.meta}`));

    const pBItems = [
      ...workload.pBLeads.map((lead) => ({
        kind: 'lead' as const,
        id: lead.id,
        code: lead.enquiryCode,
        title: lead.propertyTitle,
        meta: `${lead.customerName || 'Client'} · ${lead.locality} · ${lead.inquiryType}`,
        statusLabel: STAGE_LABELS[lead.stage],
        tone: stageTone(lead.stage),
        lead,
      })),
      ...workload.pBVerifications.map((prop) => ({
        kind: 'verification' as const,
        id: prop.id,
        code: prop.listingType.toUpperCase(),
        title: prop.title,
        meta: `${prop.locality} · Owner: ${prop.host.name}`,
        statusLabel: prop.approvalStatus.replace(/_/g, ' '),
        tone: approvalTone(prop.approvalStatus),
        prop,
      })),
      ...workload.pBTickets.map((ticket) => ({
        kind: 'ticket' as const,
        id: ticket.id,
        code: ticket.id,
        title: ticket.subject,
        meta: `${ticket.userName} (${ticket.userRole})`,
        statusLabel: ticket.status.replace('_', ' '),
        tone: (ticket.status === 'resolved' ? 'green' : 'amber') as 'green' | 'amber',
        ticket,
      })),
    ].filter((i) => matchesQuery(`${i.code} ${i.title} ${i.meta}`));

    const showA = splitLaneFilter === 'all' || splitLaneFilter === 'partner_a';
    const showB = splitLaneFilter === 'all' || splitLaneFilter === 'partner_b';

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Two-Person Workload Division"
          title="Task Split & Handoff Board"
          subtitle="Clear ownership between both co-leads across supply verification, inbound client CRM, site visits, and settlements—with instant 1-click handoff whenever someone is in the field."
        />

        {/* Balance Strip + Filters */}
        <div className="bg-white border border-[#E4E6E1] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Tasks (${pAItems.length + pBItems.length})` },
                  { id: 'partner_a', label: `${pA?.name.split(' ')[0]} · Supply (${pAItems.length})` },
                  { id: 'partner_b', label: `${pB?.name.split(' ')[0]} · Client CRM (${pBItems.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSplitLaneFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    splitLaneFilter === tab.id
                      ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                      : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1] hover:border-[#1155CC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={splitSearch}
                onChange={(e) => setSplitSearch(e.target.value)}
                placeholder="Filter property, lead code, town..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md focus:outline-none focus:border-[#1155CC]"
              />
            </div>
          </div>

          {/* Workload Split Ratio */}
          <div className="pt-3 border-t border-[#E4E6E1] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#5A687A]">
              <span>
                {pA?.name}: {workload.pATotal} active ({workload.pASharePct}%)
              </span>
              <span>
                {pB?.name}: {workload.pBTotal} active ({workload.pBSharePct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F3F2EC] overflow-hidden flex">
              <div
                className="bg-[#0B1A30] transition-all duration-300"
                style={{ width: `${workload.pASharePct}%` }}
              />
              <div
                className="bg-[#0088FF] transition-all duration-300"
                style={{ width: `${workload.pBSharePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Two-Column Partner Queues */}
        <div className={`grid grid-cols-1 ${showA && showB ? 'xl:grid-cols-2' : ''} gap-5 items-start`}>
          {showA && pA && (
            <section className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E4E6E1] bg-[#FAFAF7] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#0B1A30] text-white font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {initials(pA.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1A30] truncate">{pA.name}</div>
                    <div className="text-[11px] text-[#5A687A] truncate">
                      {getPartnerRoleTag(pA)}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#0B1A30]">
                  {pAItems.length} queued
                </span>
              </div>

              <div className="divide-y divide-[#E4E6E1]">
                {pAItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#5A687A] space-y-2">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] mx-auto" />
                    <p>Supply &amp; verification desk is clear.</p>
                  </div>
                ) : (
                  pAItems.map((item) => (
                    <div key={`${item.kind}-${item.id}`} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#1155CC]">
                              {item.code}
                            </span>
                            <StatusChip label={item.statusLabel} tone={item.tone} />
                          </div>
                          <div className="text-sm font-semibold text-[#0B1A30] mt-0.5">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#5A687A] mt-0.5">{item.meta}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {item.kind === 'verification' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() =>
                                handleVerificationDecision(
                                  item.prop,
                                  actor.role === 'admin' ? 'admin_publish' : 'approve_verification'
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-md cursor-pointer"
                            >
                              {actor.role === 'admin' ? 'Verify & Publish' : 'Verify Docs'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('property_verification')}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#334155] border border-[#E4E6E1] hover:border-[#0B1A30] rounded-md cursor-pointer"
                            >
                              Inspect File
                            </button>
                            {pB && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleAssignVerification(item.id, pB.id)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1155CC] border border-[#E4E6E1] hover:border-[#1155CC] rounded-md cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>Handoff to {pB.name.split(' ')[0]}</span>
                              </button>
                            )}
                          </>
                        )}
                        {item.kind === 'lead' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLeadId(item.id);
                                setCrmViewMode('pipeline');
                                navigate('leads_enquiries');
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-md cursor-pointer"
                            >
                              Open Lead
                            </button>
                            {pB && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleAssignLead(item.id, pB.id)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1155CC] border border-[#E4E6E1] hover:border-[#1155CC] rounded-md cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>Handoff to {pB.name.split(' ')[0]}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {showB && pB && (
            <section className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E4E6E1] bg-[#FAFAF7] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#1155CC] text-white font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {initials(pB.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1A30] truncate">{pB.name}</div>
                    <div className="text-[11px] text-[#5A687A] truncate">
                      {getPartnerRoleTag(pB)}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#1155CC]">
                  {pBItems.length} queued
                </span>
              </div>

              <div className="divide-y divide-[#E4E6E1]">
                {pBItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#5A687A] space-y-2">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] mx-auto" />
                    <p>Client CRM &amp; visit queue is clear.</p>
                  </div>
                ) : (
                  pBItems.map((item) => (
                    <div key={`${item.kind}-${item.id}`} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#1155CC]">
                              {item.code}
                            </span>
                            <StatusChip label={item.statusLabel} tone={item.tone} />
                          </div>
                          <div className="text-sm font-semibold text-[#0B1A30] mt-0.5">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#5A687A] mt-0.5">{item.meta}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {item.kind === 'lead' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLeadId(item.id);
                                setCrmViewMode('pipeline');
                                navigate('leads_enquiries');
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-md cursor-pointer"
                            >
                              Open CRM
                            </button>
                            {item.lead.stage === 'negotiation' && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleStageUpdate(item.id, 'closed_won')}
                                className="px-2.5 py-1 text-[11px] font-medium text-[#15803D] border border-[#16A34A]/40 hover:bg-[#16A34A]/5 rounded-md cursor-pointer"
                              >
                                Mark Deal Closed
                              </button>
                            )}
                            {pA && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleAssignLead(item.id, pA.id)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#334155] border border-[#E4E6E1] hover:border-[#0B1A30] rounded-md cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>Handoff to {pA.name.split(' ')[0]}</span>
                              </button>
                            )}
                          </>
                        )}

                        {item.kind === 'verification' && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate('property_verification')}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B1A30] rounded-md cursor-pointer"
                            >
                              Inspect File
                            </button>
                            {pA && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleAssignVerification(item.id, pA.id)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#334155] border border-[#E4E6E1] hover:border-[#0B1A30] rounded-md cursor-pointer"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>Return to {pA.name.split(' ')[0]}</span>
                              </button>
                            )}
                          </>
                        )}

                        {item.kind === 'ticket' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleTicketStatus(item.id, 'resolved')}
                              className="px-2.5 py-1 text-[11px] font-semibold text-[#15803D] border border-[#16A34A]/40 hover:bg-[#16A34A]/5 rounded-md cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('support_tickets')}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#334155] border border-[#E4E6E1] rounded-md cursor-pointer"
                            >
                              View Ticket
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. INVENTORY & VERIFICATION DESK
  // ─────────────────────────────────────────────────────────────────────────────
  if (
    activeTab === 'property_verification' ||
    activeTab === 'pending_approvals' ||
    activeTab === 'verification_documents' ||
    activeTab === 'all_properties' ||
    activeTab === 'rental_properties' ||
    activeTab === 'pg_coliving' ||
    activeTab === 'properties_sale' ||
    activeTab === 'pending_kyc' ||
    activeTab === 'verification_history' ||
    activeTab === 'rejection_reasons'
  ) {
    const q = invQuery.trim().toLowerCase();
    const filteredProps = properties.filter((p) => {
      if (q) {
        const match = `${p.title} ${p.locality} ${p.host.name} ${p.id}`.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (invFilter === 'attention') {
        return (
          p.approvalStatus === 'pending_verification' ||
          p.approvalStatus === 'pending_admin_approval' ||
          p.approvalStatus === 'changes_requested' ||
          Boolean(p.pendingStatusRequest)
        );
      }
      if (invFilter === 'rental') return p.listingType === 'rental';
      if (invFilter === 'pg') return p.listingType === 'pg';
      if (invFilter === 'sale') return p.listingType === 'sale';
      return true;
    });

    const pA = twoPersonTeam.partnerA;
    const pB = twoPersonTeam.partnerB;

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Supply, KYC & Listings"
          title="Inventory & Verification Desk"
          subtitle="Verify owner identity, deeds, and road access before publishing listings live—and manage availability across rentals, PGs, stays, and plots."
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiTile
            label="Live Marketplace"
            value={properties.filter((p) => p.approvalStatus === 'approved' && p.status === 'Active').length}
            accent="green"
          />
          <KpiTile
            label="Awaiting Verification"
            value={properties.filter((p) => p.approvalStatus === 'pending_verification').length}
            accent="amber"
          />
          <KpiTile
            label="Ready to Publish"
            value={properties.filter((p) => p.approvalStatus === 'pending_admin_approval').length}
            accent="blue"
          />
          <KpiTile
            label="Owner Status Requests"
            value={properties.filter((p) => Boolean(p.pendingStatusRequest)).length}
          />
        </div>

        {/* Sub-filters & Search */}
        <div className="bg-white border border-[#E4E6E1] rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'attention', label: `Needs Review (${workload.pendingProps.length})` },
                { id: 'all', label: `All Inventory (${properties.length})` },
                { id: 'rental', label: 'Rentals' },
                { id: 'pg', label: 'PG & Co-living' },
                { id: 'sale', label: 'Plots & Sales' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInvFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  invFilter === tab.id
                    ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                    : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1] hover:border-[#1155CC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={invQuery}
              onChange={(e) => setInvQuery(e.target.value)}
              placeholder="Search title, locality, owner..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md focus:outline-none focus:border-[#1155CC]"
            />
          </div>
        </div>

        {/* Verification Action Cards (when in Attention filter or when pending items exist) */}
        {invFilter === 'attention' ? (
          <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
            {filteredProps.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-[#16A34A] mx-auto" />
                <div className="text-sm font-medium text-[#0B1A30]">All submissions verified</div>
                <p className="text-xs text-[#5A687A]">
                  Switch to All Inventory to review live listings, PG bed counts, or land deeds.
                </p>
              </div>
            ) : (
              filteredProps.map((prop) => {
                const assignedId = prop.verification.assignedToId || pA?.id || '';
                return (
                  <div key={prop.id} className="p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono text-[11px] text-[#5A687A]">{prop.id}</span>
                          <StatusChip
                            label={prop.approvalStatus.replace(/_/g, ' ')}
                            tone={approvalTone(prop.approvalStatus)}
                          />
                          {prop.pendingStatusRequest && (
                            <StatusChip
                              label={`Owner Request: ${prop.pendingStatusRequest}`}
                              tone="blue"
                            />
                          )}
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#0B1A30]">
                          {prop.title}
                        </h3>
                        <p className="text-xs text-[#5A687A]">
                          Owner: <strong className="text-[#0B1A30]">{prop.host.name}</strong> ·{' '}
                          {prop.locality} ·{' '}
                          <span className="font-mono tabular-nums text-[#0B1A30]">
                            {formatListingRateLine(prop.rate, prop.cadence)}
                          </span>
                        </p>
                        <p className="text-xs text-[#334155]">
                          Doc Ref:{' '}
                          <span className="font-mono text-[#0B1A30]">
                            {prop.verification.docReference}
                          </span>{' '}
                          — {prop.verification.verificationNotes}
                        </p>
                        {prop.pendingEditSummary && (
                          <p className="text-xs text-[#B45309]">
                            Pending Owner Edit: {prop.pendingEditSummary}
                          </p>
                        )}
                      </div>

                      {/* Reviewer Checklist + 2-Person Assignment */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <StatusChip
                            label={`KYC ${prop.verification.ownerKycStatus}`}
                            tone={prop.verification.ownerKycStatus === 'verified' ? 'green' : 'amber'}
                          />
                          <StatusChip
                            label={prop.verification.addressVerified ? 'Address Verified' : 'Address Pending'}
                            tone={prop.verification.addressVerified ? 'green' : 'amber'}
                          />
                          <StatusChip
                            label={`Deed ${prop.verification.ownershipDocStatus}`}
                            tone={prop.verification.ownershipDocStatus === 'verified' ? 'green' : 'amber'}
                          />
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5A687A]">
                            Owner:
                          </span>
                          <select
                            aria-label={`Assign reviewer for ${prop.title}`}
                            value={assignedId}
                            disabled={busyId === prop.id}
                            onChange={(e) => handleAssignVerification(prop.id, e.target.value)}
                            className="px-2.5 py-1 text-xs font-medium bg-[#FAFAF7] border border-[#E4E6E1] rounded-md cursor-pointer"
                          >
                            {[pA, pB].filter(Boolean).map((op) => (
                              <option key={op!.id} value={op!.id}>
                                {op!.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E4E6E1]">
                      <input
                        type="text"
                        value={rejectionInputs[prop.id] || ''}
                        onChange={(e) =>
                          setRejectionInputs((prev) => ({ ...prev, [prop.id]: e.target.value }))
                        }
                        placeholder="Field inspection note or change request reason..."
                        className="flex-1 px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md focus:outline-none focus:border-[#1155CC]"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === prop.id}
                          onClick={() => handleVerificationDecision(prop, 'approve_verification')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md cursor-pointer"
                        >
                          Verify Docs &amp; KYC
                        </button>

                        {actor.role === 'admin' && prop.approvalStatus !== 'approved' && (
                          <button
                            type="button"
                            disabled={busyId === prop.id}
                            onClick={() => handleVerificationDecision(prop, 'admin_publish')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-md cursor-pointer"
                          >
                            Approve &amp; Publish
                          </button>
                        )}

                        {prop.pendingStatusRequest && (
                          <button
                            type="button"
                            disabled={busyId === prop.id}
                            onClick={() => handleVerificationDecision(prop, 'approve_status_request')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1155CC] rounded-md cursor-pointer"
                          >
                            Approve Request
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyId === prop.id}
                          onClick={() => handleVerificationDecision(prop, 'request_changes')}
                          className="px-3 py-1.5 text-xs font-medium text-[#B45309] border border-[#D97706]/40 hover:bg-[#D97706]/5 rounded-md cursor-pointer"
                        >
                          Request Changes
                        </button>

                        <button
                          type="button"
                          disabled={busyId === prop.id}
                          onClick={() => handleVerificationDecision(prop, 'reject')}
                          className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#DC2626]/40 hover:bg-[#DC2626]/5 rounded-md cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
            {filteredProps.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A687A]">
                No listings match this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                      <th className="py-2.5 px-4">Property</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Owner</th>
                      <th className="py-2.5 px-4 text-right">Rate</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Unit Detail</th>
                      <th className="py-2.5 px-4">Reviewer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E6E1] text-xs">
                    {filteredProps.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAFAF7]">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0B1A30] text-sm">{p.title}</div>
                          <div className="text-[#5A687A]">{p.locality}</div>
                        </td>
                        <td className="py-3 px-4 font-mono uppercase text-[#5A687A]">
                          {p.listingType}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">{p.host.name}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0B1A30]">
                          {formatListingRateLine(p.rate, p.cadence)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusChip
                            label={p.approvalStatus.replace(/_/g, ' ')}
                            tone={approvalTone(p.approvalStatus)}
                          />
                        </td>
                        <td className="py-3 px-4 text-[#5A687A]">
                          {p.pgDetails
                            ? `${p.pgDetails.occupiedBeds}/${p.pgDetails.totalBeds} beds`
                            : p.saleDetails
                            ? `${p.saleDetails.ownershipType} · ${p.saleDetails.plotSizeLabel}`
                            : p.rentalDetails
                            ? `${p.rentalDetails.furnishing} · ${p.rentalDetails.leaseDuration}`
                            : p.status}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#334155]">
                          {p.verification.assignedToName || p.verification.reviewedByAgentName || 'Gaurav Timsina'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. UNIFIED CRM PIPELINE & SITE VISITS
  // ─────────────────────────────────────────────────────────────────────────────
  if (
    activeTab === 'leads_enquiries' ||
    activeTab === 'lead_assignment' ||
    activeTab === 'follow_ups' ||
    activeTab === 'appointments' ||
    activeTab === 'deals_closures'
  ) {
    const pA = twoPersonTeam.partnerA;
    const pB = twoPersonTeam.partnerB;
    const q = crmQuery.trim().toLowerCase();

    const filteredLeads = leads.filter((l) => {
      if (crmStageFilter === 'open' && (l.stage === 'closed_won' || l.stage === 'closed_lost')) {
        return false;
      }
      if (crmStageFilter === 'closed' && l.stage !== 'closed_won' && l.stage !== 'closed_lost') {
        return false;
      }
      if (crmOwnerFilter === 'mine' && l.assignedAgentId !== actor.id) return false;
      if (crmOwnerFilter === 'partner_a' && l.assignedAgentId !== pA?.id) return false;
      if (crmOwnerFilter === 'partner_b' && l.assignedAgentId !== pB?.id) return false;
      if (q) {
        const hay = `${l.enquiryCode} ${l.propertyTitle} ${l.locality} ${l.customerName || ''} ${l.ownerName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const activeLead =
      filteredLeads.find((l) => l.id === selectedLead?.id) ?? filteredLeads[0] ?? null;

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Client Advisory & Scheduling"
          title="CRM Pipeline & Site Visits"
          subtitle="Track inbound enquiries, customer & owner private contacts, stage progression, escorted visits, and partner handoffs."
          action={
            <div className="inline-flex items-center bg-white border border-[#E4E6E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setCrmViewMode('pipeline')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  crmViewMode === 'pipeline'
                    ? 'bg-[#0B1A30] text-white'
                    : 'text-[#5A687A] hover:text-[#0B1A30]'
                }`}
              >
                CRM Pipeline ({leads.length})
              </button>
              <button
                type="button"
                onClick={() => setCrmViewMode('visits')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  crmViewMode === 'visits'
                    ? 'bg-[#0B1A30] text-white'
                    : 'text-[#5A687A] hover:text-[#0B1A30]'
                }`}
              >
                Visit Schedule ({appointments.length})
              </button>
            </div>
          }
        />

        {crmViewMode === 'visits' ? (
          <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
            {appointments.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A687A]">
                No property visits scheduled yet. Select a lead in the CRM pipeline to propose a visit slot.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                      <th className="py-2.5 px-4">Enquiry</th>
                      <th className="py-2.5 px-4">Client</th>
                      <th className="py-2.5 px-4">Property</th>
                      <th className="py-2.5 px-4">Date &amp; Slot</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E6E1] text-xs">
                    {appointments.map((apt) => (
                      <tr key={apt.id} className="hover:bg-[#FAFAF7]">
                        <td className="py-3 px-4 font-mono font-semibold text-[#1155CC]">
                          {apt.enquiryCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0B1A30]">{apt.customerName}</div>
                          <div className="font-mono text-[#5A687A]">{apt.customerPhone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#0B1A30]">{apt.propertyTitle}</div>
                          <div className="text-[#5A687A]">{apt.locality}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#0B1A30]">
                          {apt.proposedDate} · {apt.proposedSlot}
                        </td>
                        <td className="py-3 px-4">
                          <StatusChip
                            label={apt.status.replace('_', ' ')}
                            tone={apt.status === 'confirmed' ? 'green' : 'amber'}
                          />
                        </td>
                        <td className="py-3 px-4 text-[#5A687A]">
                          {apt.ownerNote || apt.agentNote || 'Managed slot'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Filter Toolbar */}
            <div className="bg-white border border-[#E4E6E1] rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'open', label: 'Active Pipeline' },
                    { id: 'closed', label: 'Closed' },
                    { id: 'all', label: 'All Leads' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCrmStageFilter(s.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                      crmStageFilter === s.id
                        ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                        : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}

                <span className="h-4 w-px bg-[#E4E6E1] mx-1 hidden sm:inline-block" />

                {(
                  [
                    { id: 'all', label: 'Both Desks' },
                    { id: 'mine', label: 'My Assigned' },
                    ...(pB ? [{ id: 'partner_b' as const, label: pB.name.split(' ')[0] }] : []),
                    ...(pA ? [{ id: 'partner_a' as const, label: pA.name.split(' ')[0] }] : []),
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setCrmOwnerFilter(o.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                      crmOwnerFilter === o.id
                        ? 'bg-[#1155CC] text-white border-[#1155CC]'
                        : 'bg-white text-[#5A687A] border-[#E4E6E1] hover:text-[#0B1A30]'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64">
                <Search className="w-3.5 h-3.5 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={crmQuery}
                  onChange={(e) => setCrmQuery(e.target.value)}
                  placeholder="Search enquiry code, client..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md focus:outline-none focus:border-[#1155CC]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Lead List */}
              <div className="xl:col-span-5 bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
                {filteredLeads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#5A687A]">
                    No leads matching these filters.
                  </div>
                ) : (
                  filteredLeads.map((lead) => {
                    const isSelected = activeLead?.id === lead.id;
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#0088FF]/[0.06]' : 'hover:bg-[#FAFAF7]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#1155CC]">
                            {lead.enquiryCode}
                          </span>
                          <StatusChip
                            label={STAGE_LABELS[lead.stage]}
                            tone={stageTone(lead.stage)}
                          />
                        </div>
                        <div className="mt-1 text-sm font-semibold text-[#0B1A30]">
                          {lead.propertyTitle}
                        </div>
                        <div className="text-xs text-[#5A687A] mt-0.5">
                          Client: <strong className="text-[#0B1A30]">{lead.customerName}</strong> ·{' '}
                          {lead.locality}
                        </div>
                        <div className="text-[11px] font-mono text-[#5A687A] mt-1.5 flex items-center justify-between">
                          <span>Lead Owner: {lead.assignedAgentName || 'Unassigned'}</span>
                          <span>{lead.preferredDate || 'Flexible'}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Active Lead Workspace */}
              <div className="xl:col-span-7">
                {!activeLead ? (
                  <div className="bg-white border border-[#E4E6E1] rounded-lg p-8 text-center text-sm text-[#5A687A]">
                    Select a lead from the list to inspect details and log actions.
                  </div>
                ) : (
                  <div className="bg-white border border-[#E4E6E1] rounded-lg p-5 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E6E1]">
                      <div>
                        <div className="font-mono text-xs font-semibold text-[#1155CC]">
                          {activeLead.enquiryCode} · {activeLead.inquiryType}
                        </div>
                        <h2 className="font-display text-lg font-semibold text-[#0B1A30] mt-0.5">
                          {activeLead.propertyTitle}
                        </h2>
                        <p className="text-xs text-[#5A687A]">
                          {activeLead.locality} · Target: {activeLead.preferredDate || 'Flexible'} (
                          {activeLead.durationLabel})
                        </p>
                      </div>
                      <StatusChip
                        label={STAGE_LABELS[activeLead.stage]}
                        tone={stageTone(activeLead.stage)}
                      />
                    </div>

                    {/* Private Contacts Bar */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 px-4 bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg text-xs">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#5A687A]">
                          Client Contact
                        </div>
                        <div className="font-semibold text-[#0B1A30] mt-0.5">
                          {activeLead.customerName}
                        </div>
                        <div className="font-mono text-[#1155CC]">
                          {activeLead.customerPhone || 'No phone provided'}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#5A687A]">
                          Owner Contact
                        </div>
                        <div className="font-semibold text-[#0B1A30] mt-0.5">
                          {activeLead.ownerName}
                        </div>
                        <div className="font-mono text-[#1155CC]">{activeLead.ownerPhone}</div>
                      </div>
                    </div>

                    {/* Stage Progression + Two-Person Assignment */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A] mb-1">
                          Pipeline Stage
                        </label>
                        <select
                          value={activeLead.stage}
                          disabled={busyId === activeLead.id}
                          onChange={(e) =>
                            handleStageUpdate(activeLead.id, e.target.value as CrmLeadStage)
                          }
                          className="w-full px-3 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                        >
                          {CRM_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {STAGE_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A] mb-1">
                          Assigned Co-Lead
                        </label>
                        <select
                          value={activeLead.assignedAgentId || ''}
                          disabled={busyId === activeLead.id}
                          onChange={(e) => handleAssignLead(activeLead.id, e.target.value)}
                          className="w-full px-3 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                        >
                          <option value="">Select partner...</option>
                          {twoPersonTeam.list.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.name} ({op.role === 'admin' ? 'Supply' : 'Client CRM'})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Schedule Visit + Internal Timeline Entry */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#E4E6E1]">
                      <form onSubmit={handleScheduleVisit} className="space-y-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1A30]">
                          <CalendarPlus className="w-3.5 h-3.5 text-[#1155CC]" />
                          <span>Schedule Property Visit</span>
                        </div>
                        <select
                          value={matchPropId || activeLead.propertyId}
                          onChange={(e) => setMatchPropId(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                        >
                          {properties
                            .filter(
                              (p) =>
                                p.approvalStatus === 'approved' || p.id === activeLead.propertyId
                            )
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.locality})
                              </option>
                            ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={visitDate}
                            onChange={(e) => setVisitDate(e.target.value)}
                            className="px-2.5 py-1.5 text-xs font-mono bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                          />
                          <input
                            type="text"
                            value={visitSlot}
                            onChange={(e) => setVisitSlot(e.target.value)}
                            className="px-2.5 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={busyId === activeLead.id}
                          className="w-full py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-md cursor-pointer"
                        >
                          Send Visit Slot Request
                        </button>
                      </form>

                      <form onSubmit={handleAddNote} className="space-y-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1A30]">
                          <MessageSquarePlus className="w-3.5 h-3.5 text-[#1155CC]" />
                          <span>Internal Activity Note</span>
                        </div>
                        <div className="flex gap-1.5">
                          {(['call', 'message', 'note'] as const).map((k) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setNoteKind(k)}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border capitalize cursor-pointer ${
                                noteKind === k
                                  ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                                  : 'bg-[#FAFAF7] text-[#5A687A] border-[#E4E6E1]'
                              }`}
                            >
                              {k}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Log call summary, owner confirmation, or terms..."
                          className="w-full px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                        />
                        <button
                          type="submit"
                          disabled={busyId === activeLead.id}
                          className="w-full py-2 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-md cursor-pointer"
                        >
                          Log Entry
                        </button>
                      </form>
                    </div>

                    {/* Internal Timeline */}
                    <div className="pt-3 border-t border-[#E4E6E1] space-y-2">
                      <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                        Internal Activity Timeline
                      </div>
                      <div className="divide-y divide-[#E4E6E1] border border-[#E4E6E1] rounded-md max-h-60 overflow-y-auto panel-scrollbar">
                        {(activeLead.internalTimeline ?? [])
                          .slice()
                          .reverse()
                          .map((entry) => (
                            <div key={entry.id} className="p-3 text-xs space-y-0.5 bg-[#FAFAF7]/50">
                              <div className="flex items-center justify-between text-[11px] text-[#5A687A]">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#0B1A30]">
                                  <PhoneCall className="w-3 h-3 text-[#1155CC]" />
                                  {entry.actorName} · {entry.kind}
                                </span>
                                <span className="font-mono tabular-nums">
                                  {new Date(entry.timestamp).toLocaleString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="text-[#334155]">{entry.summary}</p>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. DEALS & SETTLEMENTS
  // ─────────────────────────────────────────────────────────────────────────────
  if (activeTab === 'revenue' || activeTab === 'commissions') {
    const closedRevenue = deals
      .filter((d) => d.outcome === 'closed_won')
      .reduce((acc, d) => acc + d.commissionAmount, 0);
    const pipelineCommission = deals
      .filter((d) => d.outcome === 'negotiating')
      .reduce((acc, d) => acc + d.commissionAmount, 0);
    const totalDealVolume = deals.reduce((acc, d) => acc + d.dealValue, 0);

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Commercial Ledger"
          title="Deals & Commission Settlements"
          subtitle="Closed transaction volumes, platform commissions, and payment status tracking."
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <KpiTile
            label="Realized Commission"
            value={formatINR(closedRevenue)}
            hint="Settled & closed-won"
            accent="green"
          />
          <KpiTile
            label="Negotiating Pipeline"
            value={formatINR(pipelineCommission)}
            hint="Active late-stage deals"
            accent="blue"
          />
          <KpiTile
            label="Tracked Transaction Volume"
            value={formatINR(totalDealVolume)}
            hint={`${deals.length} recorded deals`}
          />
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
          {deals.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5A687A]">
              No deals recorded yet. Moving a CRM lead to Deal Closed automatically creates a settlement record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                    <th className="py-2.5 px-4">Deal Ref</th>
                    <th className="py-2.5 px-4">Property</th>
                    <th className="py-2.5 px-4">Vertical</th>
                    <th className="py-2.5 px-4 text-right">Deal Value</th>
                    <th className="py-2.5 px-4 text-right">Commission</th>
                    <th className="py-2.5 px-4">Outcome</th>
                    <th className="py-2.5 px-4">Settlement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {deals.map((d) => (
                    <tr key={d.id} className="hover:bg-[#FAFAF7]">
                      <td className="py-3 px-4 font-mono font-semibold text-[#1155CC]">
                        {d.enquiryCode}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0B1A30] text-sm">
                        {d.propertyTitle}
                      </td>
                      <td className="py-3 px-4 font-mono uppercase text-[#5A687A]">
                        {d.listingType}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B1A30]">
                        {formatINR(d.dealValue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1A30]">
                        {formatINR(d.commissionAmount)} ({d.commissionRatePct}%)
                      </td>
                      <td className="py-3 px-4">
                        <StatusChip
                          label={d.outcome.replace('_', ' ')}
                          tone={d.outcome === 'closed_won' ? 'green' : 'amber'}
                        />
                      </td>
                      <td className="py-3 px-4">
                        {actor.role === 'admin' ? (
                          <select
                            aria-label={`Settlement status for ${d.enquiryCode}`}
                            value={d.paymentStatus}
                            onChange={async (e) => {
                              await apiUpdateDealPayment(
                                d.id,
                                e.target.value as 'pending' | 'partial' | 'paid'
                              );
                              await refreshWorkspace();
                            }}
                            className="px-2.5 py-1 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md cursor-pointer"
                          >
                            <option value="pending">Pending</option>
                            <option value="partial">Partial</option>
                            <option value="paid">Paid</option>
                          </select>
                        ) : (
                          <StatusChip
                            label={d.paymentStatus}
                            tone={d.paymentStatus === 'paid' ? 'green' : 'amber'}
                          />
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

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. SUPPORT & DIRECTORY (Tickets, Flagged Reports, Customers, Property Owners)
  // ─────────────────────────────────────────────────────────────────────────────
  if (
    activeTab === 'support_tickets' ||
    activeTab === 'reports' ||
    activeTab === 'customers' ||
    activeTab === 'property_owners'
  ) {
    const q = dirQuery.trim().toLowerCase();

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Client Concierge & Contacts"
          title="Support & Directory"
          subtitle="Resolve customer support tickets, inspect listing reports, and look up verified owners or clients."
        />

        <div className="bg-white border border-[#E4E6E1] rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'tickets', label: `Support Tickets (${tickets.length})` },
                { id: 'reports', label: `Flagged Reports (${reports.length})` },
                { id: 'customers', label: `Customers (${customers.length})` },
                { id: 'owners', label: `Owners (${owners.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDirSubTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  dirSubTab === t.id
                    ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                    : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={dirQuery}
              onChange={(e) => setDirQuery(e.target.value)}
              placeholder="Search name, subject, town..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md focus:outline-none focus:border-[#1155CC]"
            />
          </div>
        </div>

        {dirSubTab === 'tickets' && (
          <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
            {tickets.filter((t) => !q || `${t.subject} ${t.userName} ${t.id}`.toLowerCase().includes(q)).length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A687A]">
                Support queue is clean.
              </div>
            ) : (
              tickets
                .filter((t) => !q || `${t.subject} ${t.userName} ${t.id}`.toLowerCase().includes(q))
                .map((t) => (
                  <div
                    key={t.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-semibold text-[#1155CC]">{t.id}</span>
                        <StatusChip
                          label={t.status.replace('_', ' ')}
                          tone={t.status === 'resolved' ? 'green' : 'amber'}
                        />
                      </div>
                      <div className="text-sm font-semibold text-[#0B1A30]">{t.subject}</div>
                      <div className="text-[#5A687A]">
                        {t.userName} ({t.userRole}) — {t.message}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Status for ticket ${t.id}`}
                        value={t.status}
                        disabled={busyId === t.id}
                        onChange={(e) =>
                          handleTicketStatus(t.id, e.target.value as SupportTicket['status'])
                        }
                        className="px-2.5 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md cursor-pointer"
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {dirSubTab === 'reports' && (
          <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
            {reports.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A687A]">
                No flagged listing reports right now.
              </div>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="p-4 flex justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#0B1A30]">
                      Listing {r.listingId} · {r.reason}
                    </div>
                    <p className="text-[#5A687A]">{r.details || 'No extra details'}</p>
                  </div>
                  <span className="font-mono text-[#5A687A]">{r.id}</span>
                </div>
              ))
            )}
          </div>
        )}

        {(dirSubTab === 'customers' || dirSubTab === 'owners') && (
          <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                    <th className="py-2.5 px-4">Name</th>
                    <th className="py-2.5 px-4">Contact</th>
                    <th className="py-2.5 px-4">Town / Hub</th>
                    <th className="py-2.5 px-4">KYC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1] text-xs">
                  {(dirSubTab === 'customers' ? customers : owners)
                    .filter((u) => !q || `${u.name} ${u.town} ${u.email}`.toLowerCase().includes(q))
                    .map((u) => (
                      <tr key={u.id} className="hover:bg-[#FAFAF7]">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0B1A30] text-sm">{u.name}</div>
                          <div className="text-[#5A687A]">{u.title}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-[#1155CC]">{u.phone}</div>
                          <div className="text-[#5A687A]">{u.email}</div>
                        </td>
                        <td className="py-3 px-4 text-[#334155]">{u.town}</td>
                        <td className="py-3 px-4">
                          <StatusChip
                            label={u.kycStatus || 'verified'}
                            tone={u.kycStatus === 'pending' ? 'amber' : 'green'}
                          />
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

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. AUDIT & TWO-PERSON DIVISION RULES
  // ─────────────────────────────────────────────────────────────────────────────
  if (
    activeTab === 'staff_permissions' ||
    activeTab === 'activity_log' ||
    activeTab === 'locations' ||
    activeTab === 'categories' ||
    activeTab === 'settings'
  ) {
    const aq = auditQuery.trim().toLowerCase();
    const filteredAudit = auditLogs.filter(
      (log) =>
        !aq ||
        `${log.action} ${log.targetId} ${log.details} ${log.actorName}`.toLowerCase().includes(aq)
    );

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Operating Charter & Audit"
          title="Two-Person Division & Platform Audit"
          subtitle="Clear responsibility split between both co-leads, immutable activity ledger, and regional hub coverage."
        />

        <div className="bg-white border border-[#E4E6E1] rounded-lg p-3.5 flex flex-wrap gap-1.5">
          {(
            [
              { id: 'division', label: '2-Person Responsibility Split' },
              { id: 'audit', label: `Audit Log (${auditLogs.length})` },
              { id: 'clusters', label: 'Regional Hubs & Categories' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setGovSubTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                govSubTab === t.id
                  ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                  : 'bg-[#FAFAF7] text-[#334155] border-[#E4E6E1]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {govSubTab === 'division' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {twoPersonTeam.list.map((op) => (
                <div
                  key={op.id}
                  className="bg-white border border-[#E4E6E1] rounded-lg p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 rounded-md text-white font-mono text-xs font-semibold flex items-center justify-center ${
                          op.role === 'admin' ? 'bg-[#0B1A30]' : 'bg-[#1155CC]'
                        }`}
                      >
                        {initials(op.name)}
                      </span>
                      <div>
                        <div className="font-display text-base font-semibold text-[#0B1A30]">
                          {op.name}
                        </div>
                        <div className="text-xs text-[#5A687A]">{getPartnerRoleTag(op)}</div>
                      </div>
                    </div>
                    <StatusChip label="Active Co-Lead" tone="green" />
                  </div>
                  <div className="pt-2 border-t border-[#E4E6E1] flex flex-wrap justify-between gap-2 text-xs text-[#5A687A]">
                    <span className="font-mono">{op.phone}</span>
                    <span>{op.town}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono text-[10.5px] uppercase tracking-wider text-[#5A687A]">
                      <th className="py-2.5 px-4">Workflow Domain</th>
                      <th className="py-2.5 px-4">Gaurav Timsina (Partner A)</th>
                      <th className="py-2.5 px-4">Darpan Dahal (Partner B)</th>
                      <th className="py-2.5 px-4">Backup &amp; Handoff Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E6E1]">
                    {TWO_PERSON_OPERATING_SPLIT.map((row) => (
                      <tr key={row.domain} className="hover:bg-[#FAFAF7]">
                        <td className="py-3 px-4 font-semibold text-[#0B1A30]">{row.domain}</td>
                        <td className="py-3 px-4 text-[#334155]">{row.partnerA}</td>
                        <td className="py-3 px-4 text-[#334155]">{row.partnerB}</td>
                        <td className="py-3 px-4 text-[#5A687A]">{row.handoffRule}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {govSubTab === 'audit' && (
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#5A687A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Filter audit action, actor, or target..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E4E6E1] rounded-md"
              />
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
              {filteredAudit.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5A687A]">
                  No audit events match your search.
                </div>
              ) : (
                filteredAudit.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[#1155CC]">{log.action}</span>
                        <span className="text-[#5A687A]">· {log.targetId}</span>
                      </div>
                      <div className="text-[#0B1A30] mt-0.5">{log.details}</div>
                    </div>
                    <div className="text-right text-[#5A687A] shrink-0">
                      <div className="font-medium text-[#0B1A30]">{log.actorName}</div>
                      <div className="font-mono tabular-nums">
                        {new Date(log.timestamp).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {govSubTab === 'clusters' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
              <div className="px-4 py-3 border-b border-[#E4E6E1] font-display text-sm font-semibold text-[#0B1A30]">
                Active Sikkim &amp; Darjeeling Hubs
              </div>
              {SIKKIM_CLUSTERS.map((c) => (
                <div key={c.id} className="p-4 space-y-1">
                  <div className="font-display text-sm font-semibold text-[#0B1A30]">{c.name}</div>
                  <div className="text-xs text-[#5A687A]">{c.tagline}</div>
                  <div className="text-xs text-[#334155]">
                    Localities: {c.localities.join(', ')}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E4E6E1] rounded-lg divide-y divide-[#E4E6E1]">
              <div className="px-4 py-3 border-b border-[#E4E6E1] font-display text-sm font-semibold text-[#0B1A30]">
                Marketplace Categories
              </div>
              {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((k) => (
                <div key={k} className="p-4 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0B1A30]">{CATEGORY_LABELS[k]}</span>
                  <span className="font-mono text-[#5A687A]">{k}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. DEFAULT: EXECUTIVE COMMAND OVERVIEW (TWO-PERSON WORKSPACE)
  // ─────────────────────────────────────────────────────────────────────────────
  const activeListingsCount = properties.filter(
    (p) => p.approvalStatus === 'approved' && p.status === 'Active'
  ).length;
  const realizedCommission = deals
    .filter((d) => d.outcome === 'closed_won')
    .reduce((acc, d) => acc + d.commissionAmount, 0);

  const pA = twoPersonTeam.partnerA;
  const pB = twoPersonTeam.partnerB;

  // Vertical breakdown for simple horizontal bars
  const verticals = [
    {
      label: 'Stays & Homestays',
      count: properties.filter((p) => p.listingType === 'stay').length,
      color: 'bg-[#0B1A30]',
    },
    {
      label: 'Monthly Rentals',
      count: properties.filter((p) => p.listingType === 'rental').length,
      color: 'bg-[#1155CC]',
    },
    {
      label: 'PG & Co-living',
      count: properties.filter((p) => p.listingType === 'pg').length,
      color: 'bg-[#0088FF]',
    },
    {
      label: 'Plots & Land Sales',
      count: properties.filter((p) => p.listingType === 'sale').length,
      color: 'bg-[#1E4D3B]',
    },
  ];
  const maxVertical = Math.max(1, ...verticals.map((v) => v.count));

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow={`Signed in as ${actor.name}`}
        title="Asquid Two-Person Command Desk"
        subtitle="Unified view across verified Sikkim inventory, pending KYC approvals, active client enquiries, and scheduled site visits."
        action={
          <button
            type="button"
            onClick={() => navigate('task_split')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Open 2-Person Task Board</span>
          </button>
        }
      />

      {/* Executive KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile
          label="Live Verified Spaces"
          value={activeListingsCount}
          hint={`${properties.length} total properties`}
          accent="navy"
        />
        <KpiTile
          label="Pending Review"
          value={workload.pendingProps.length}
          hint="KYC, deed or edit checks"
          accent="amber"
        />
        <KpiTile
          label="Open Client Enquiries"
          value={workload.openLeads.length}
          hint={`${workload.activeVisits.length} visits scheduled`}
          accent="blue"
        />
        <KpiTile
          label="Realized Commission"
          value={formatINR(realizedCommission)}
          hint={`${deals.filter((d) => d.outcome === 'closed_won').length} closed deals`}
          accent="green"
        />
      </div>

      {/* Two-Person Division Overview */}
      <section className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E6E1] bg-[#FAFAF7] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1A30]">
              Active Workload Split (2 Co-Leads)
            </h2>
            <p className="text-xs text-[#5A687A]">
              Supply &amp; governance anchored by {pA?.name.split(' ')[0]}; inbound CRM, visits &amp; support anchored by {pB?.name.split(' ')[0]}.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#5A687A]">
            {workload.pASharePct}% / {workload.pBSharePct}% load balance
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E4E6E1]">
          {pA && (
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#0B1A30] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials(pA.name)}
                  </span>
                  <div>
                    <div className="font-display text-base font-semibold text-[#0B1A30]">
                      {pA.name}
                    </div>
                    <div className="text-xs text-[#5A687A]">
                      Partner A · Supply, Verification &amp; Settlements
                    </div>
                  </div>
                </div>
                <span className="font-mono text-lg font-bold tabular-nums text-[#0B1A30]">
                  {workload.pATotal}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E4E6E1] text-xs">
                <div>
                  <div className="text-[#5A687A]">Verifications</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {workload.pAVerifications.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A687A]">Assigned Leads</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {workload.pALeads.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A687A]">Pending Deals</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {deals.filter((d) => d.paymentStatus !== 'paid').length}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('property_verification')}
                  className="px-3 py-1.5 text-xs font-medium text-[#0B1A30] border border-[#E4E6E1] hover:border-[#0B1A30] rounded-md cursor-pointer"
                >
                  Open Verification Queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitLaneFilter('partner_a');
                    navigate('task_split');
                  }}
                  className="text-xs font-medium text-[#1155CC] hover:underline cursor-pointer"
                >
                  View Lane →
                </button>
              </div>
            </div>
          )}

          {pB && (
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#1155CC] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials(pB.name)}
                  </span>
                  <div>
                    <div className="font-display text-base font-semibold text-[#0B1A30]">
                      {pB.name}
                    </div>
                    <div className="text-xs text-[#5A687A]">
                      Partner B · Client CRM, Visits &amp; Support
                    </div>
                  </div>
                </div>
                <span className="font-mono text-lg font-bold tabular-nums text-[#1155CC]">
                  {workload.pBTotal}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E4E6E1] text-xs">
                <div>
                  <div className="text-[#5A687A]">Open Enquiries</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {workload.pBLeads.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A687A]">Active Visits</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {workload.activeVisits.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#5A687A]">Open Tickets</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0B1A30] mt-0.5">
                    {workload.pBTickets.length}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('leads_enquiries')}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-md cursor-pointer"
                >
                  Open Client CRM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitLaneFilter('partner_b');
                    navigate('task_split');
                  }}
                  className="text-xs font-medium text-[#1155CC] hover:underline cursor-pointer"
                >
                  View Lane →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Operational Grid: Priority Queue + Supply Mix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B1A30]">
              Active Client Enquiries
            </h2>
            <button
              type="button"
              onClick={() => navigate('leads_enquiries')}
              className="text-xs font-medium text-[#1155CC] hover:underline cursor-pointer"
            >
              Manage all ({leads.length})
            </button>
          </div>
          <div className="divide-y divide-[#E4E6E1]">
            {leads.slice(0, 5).map((lead) => (
              <div
                key={lead.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAF7]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#1155CC]">
                      {lead.enquiryCode}
                    </span>
                    <StatusChip label={STAGE_LABELS[lead.stage]} tone={stageTone(lead.stage)} />
                  </div>
                  <div className="text-sm font-semibold text-[#0B1A30] truncate mt-0.5">
                    {lead.propertyTitle}
                  </div>
                  <div className="text-xs text-[#5A687A]">
                    {lead.customerName} · {lead.locality} · Owner:{' '}
                    <span className="text-[#0B1A30]">{lead.assignedAgentName || 'Unassigned'}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLeadId(lead.id);
                    navigate('leads_enquiries');
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-[#334155] border border-[#E4E6E1] hover:border-[#1155CC] rounded-md shrink-0 cursor-pointer"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 space-y-5">
          {/* Verification Snapshot */}
          <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                Verification Queue
              </h2>
              <ClipboardCheck className="w-4 h-4 text-[#1155CC]" />
            </div>
            <div className="divide-y divide-[#E4E6E1]">
              {workload.pendingProps.slice(0, 4).map((p) => (
                <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1A30] truncate">{p.title}</div>
                    <div className="text-xs text-[#5A687A]">
                      {p.host.name} · {p.locality}
                    </div>
                  </div>
                  <StatusChip
                    label={p.approvalStatus.replace(/_/g, ' ')}
                    tone={approvalTone(p.approvalStatus)}
                  />
                </div>
              ))}
              {workload.pendingProps.length === 0 && (
                <div className="p-6 text-center text-xs text-[#5A687A] flex items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  <span>All submitted properties are verified.</span>
                </div>
              )}
            </div>
          </div>

          {/* Inventory Vertical Mix */}
          <div className="bg-white border border-[#E4E6E1] rounded-lg p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#0B1A30]">
                Marketplace Supply Mix
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#5A687A]">
                {properties.length} listings
              </span>
            </div>
            <div className="space-y-2.5">
              {verticals.map((v) => (
                <div key={v.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#334155] font-medium">{v.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#0B1A30]">
                      {v.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F3F2EC] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${v.color}`}
                      style={{ width: `${Math.round((v.count / maxVertical) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
