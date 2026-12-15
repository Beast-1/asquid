import { useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  PhoneCall,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatINR, formatListingRateLine } from '../../lib/api';
import {
  apiAddLeadNote,
  apiAssignLead,
  apiScheduleVisit,
  apiUpdateDealPayment,
  apiUpdateLeadStage,
  apiVerifyPropertyAction,
} from '../../lib/ecosystemApi';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import {
  CATEGORY_LABELS,
  type PropertyCategory,
} from '../../types/property';
import {
  STAGE_LABELS,
  type CrmEnquiryLead,
  type CrmLeadStage,
  type ManagedProperty,
} from '../../types/ecosystem';
import {
  approvalTone,
  KpiTile,
  PERMISSION_MATRIX_ROWS,
  SectionHeader,
  stageTone,
  StatusChip,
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

export function OperationsViews({ activeTab }: { activeTab: string }) {
  const { actor, workspace, refreshWorkspace } = useEcosystem();
  const { refreshMarketplace } = useMarketplace();

  const ops = workspace?.opsData;
  const properties = ops?.properties ?? [];
  const leads = ops?.leads ?? [];
  const appointments = ops?.appointments ?? [];
  const agents = ops?.agents ?? [];
  const deals = ops?.deals ?? [];
  const auditLogs = ops?.auditLogs ?? [];
  const customers = ops?.customers ?? [];
  const owners = ops?.owners ?? [];
  const reports = ops?.reports ?? [];
  const tickets = workspace?.supportTickets ?? [];
  const allUsers = ops?.allUsers ?? [];

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteKind, setNoteKind] = useState<'call' | 'message' | 'note'>('call');
  const [noteText, setNoteText] = useState('');
  const [matchPropId, setMatchPropId] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-18');
  const [visitSlot, setVisitSlot] = useState('11:00 AM – 11:45 AM');
  const [rejectionInputs, setRejectionInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const selectedLead: CrmEnquiryLead | null =
    leads.find((l) => l.id === selectedLeadId) ?? leads[0] ?? null;

  async function handleAssign(leadId: string, agentId: string) {
    setBusyId(leadId);
    try {
      await apiAssignLead(leadId, agentId);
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
        agentNote: `Scheduled by ${actor.name} (${actor.role})`,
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

  // ── 1. VERIFICATION AGENT VIEWS (and Verification sub-views in Admin/Ops) ──
  if (
    actor.role === 'verification_agent' ||
    activeTab === 'property_verification' ||
    activeTab === 'pending_approvals' ||
    activeTab === 'verification_documents'
  ) {
    const queue = properties.filter((p) => {
      if (activeTab === 'pending_kyc') return p.verification.ownerKycStatus !== 'verified';
      if (activeTab === 'verification_history') return p.approvalStatus === 'approved' || p.approvalStatus === 'rejected';
      if (activeTab === 'rejection_reasons') return Boolean(p.verification.rejectionReason);
      if (activeTab === 'pending_approvals') {
        return (
          p.approvalStatus === 'pending_verification' ||
          p.approvalStatus === 'pending_admin_approval' ||
          p.approvalStatus === 'changes_requested' ||
          Boolean(p.pendingStatusRequest)
        );
      }
      return true;
    });

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow={
            actor.role === 'verification_agent' ? 'Verification Agent Queue' : 'Property Verification'
          }
          title={
            activeTab === 'pending_kyc'
              ? 'Pending Owner KYC'
              : activeTab === 'pending_approvals'
              ? 'Pending Approvals & Owner Requests'
              : activeTab === 'verification_history'
              ? 'Verification History'
              : activeTab === 'rejection_reasons'
              ? 'Rejection Reasons Log'
              : 'Property & Ownership Verification'
          }
          subtitle={
            actor.role === 'verification_agent'
              ? 'Verify owner KYC, address, and ownership authorization. Property pricing and customer CRM notes remain isolated.'
              : 'Review field agent inspections, approve verified properties onto the public marketplace, or process owner status change requests.'
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiTile
            label="Pending Verification"
            value={properties.filter((p) => p.approvalStatus === 'pending_verification').length}
          />
          <KpiTile
            label="Awaiting Admin Publish"
            value={properties.filter((p) => p.approvalStatus === 'pending_admin_approval').length}
          />
          <KpiTile
            label="Verified & Approved"
            value={properties.filter((p) => p.approvalStatus === 'approved').length}
          />
          <KpiTile
            label="Owner Status Requests"
            value={properties.filter((p) => Boolean(p.pendingStatusRequest)).length}
          />
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {queue.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">
              No records in this verification filter right now.
            </div>
          ) : (
            queue.map((prop) => (
              <div key={prop.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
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
                    <h3 className="font-display text-base font-semibold text-[#0B1A30]">
                      {prop.title}
                    </h3>
                    <p className="text-xs text-[#5A687A]">
                      Owner: <strong className="text-[#0B1A30]">{prop.host.name}</strong> ·{' '}
                      {prop.locality} · Doc Ref:{' '}
                      <span className="font-mono text-[#0B1A30]">
                        {prop.verification.docReference}
                      </span>
                    </p>
                    <p className="text-xs text-[#334155]">
                      {prop.verification.verificationNotes}
                    </p>
                    {prop.pendingEditSummary && (
                      <p className="text-xs text-[#B45309]">
                        Pending Owner Edit: {prop.pendingEditSummary}
                      </p>
                    )}
                    {prop.verification.rejectionReason && (
                      <p className="text-xs text-[#B91C1C]">
                        Rejection reason: {prop.verification.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                    <StatusChip
                      label={`KYC: ${prop.verification.ownerKycStatus}`}
                      tone={prop.verification.ownerKycStatus === 'verified' ? 'green' : 'amber'}
                    />
                    <StatusChip
                      label={prop.verification.addressVerified ? 'Address Checked' : 'Address Pending'}
                      tone={prop.verification.addressVerified ? 'green' : 'amber'}
                    />
                    <StatusChip
                      label={`Ownership: ${prop.verification.ownershipDocStatus}`}
                      tone={prop.verification.ownershipDocStatus === 'verified' ? 'green' : 'amber'}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E4E6E1]">
                  <input
                    type="text"
                    value={rejectionInputs[prop.id] || ''}
                    onChange={(e) =>
                      setRejectionInputs((prev) => ({ ...prev, [prop.id]: e.target.value }))
                    }
                    placeholder="Verification note / rejection reason..."
                    className="flex-1 px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === prop.id}
                      onClick={() => handleVerificationDecision(prop, 'approve_verification')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                    >
                      Verify Docs &amp; KYC
                    </button>

                    {actor.role === 'admin' && prop.approvalStatus !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === prop.id}
                        onClick={() => handleVerificationDecision(prop, 'admin_publish')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg cursor-pointer"
                      >
                        Approve &amp; Publish Live
                      </button>
                    )}

                    {prop.pendingStatusRequest && (
                      <button
                        type="button"
                        disabled={busyId === prop.id}
                        onClick={() => handleVerificationDecision(prop, 'approve_status_request')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1A30] rounded-lg cursor-pointer"
                      >
                        Approve Owner Request
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === prop.id}
                      onClick={() => handleVerificationDecision(prop, 'request_changes')}
                      className="px-3 py-1.5 text-xs font-medium text-[#B45309] border border-[#D97706]/40 rounded-lg cursor-pointer"
                    >
                      Request Changes
                    </button>

                    <button
                      type="button"
                      disabled={busyId === prop.id}
                      onClick={() => handleVerificationDecision(prop, 'reject')}
                      className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#DC2626]/40 rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>

                    {actor.role === 'admin' && prop.approvalStatus === 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === prop.id}
                        onClick={() => handleVerificationDecision(prop, 'suspend')}
                        className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#DC2626]/10 rounded-lg cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ── 2. CRM LEADS & SALES WORKSPACE ──
  if (
    activeTab === 'my_leads' ||
    activeTab === 'new_enquiries' ||
    activeTab === 'follow_ups_due' ||
    activeTab === 'interested_customers' ||
    activeTab === 'matched_properties' ||
    activeTab === 'negotiations' ||
    activeTab === 'closed_deals' ||
    activeTab === 'lost_leads' ||
    activeTab === 'leads_enquiries' ||
    activeTab === 'lead_assignment' ||
    activeTab === 'follow_ups' ||
    activeTab === 'deals_closures'
  ) {
    const filteredLeads = leads.filter((l) => {
      if (activeTab === 'new_enquiries') return l.stage === 'enquiry_received';
      if (activeTab === 'follow_ups_due' || activeTab === 'follow_ups') {
        return l.stage !== 'closed_won' && l.stage !== 'closed_lost';
      }
      if (activeTab === 'negotiations') return l.stage === 'negotiation';
      if (activeTab === 'closed_deals' || activeTab === 'deals_closures') {
        return l.stage === 'closed_won' || l.stage === 'negotiation';
      }
      if (activeTab === 'lost_leads') return l.stage === 'closed_lost';
      return true;
    });

    const activeLead =
      filteredLeads.find((l) => l.id === selectedLead?.id) ?? filteredLeads[0] ?? null;

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow={actor.role === 'sales_agent' ? 'Sales & Relationship CRM' : 'Asquid CRM Pipeline'}
          title={
            activeTab === 'lead_assignment'
              ? 'Lead Assignment Queue'
              : activeTab === 'deals_closures' || activeTab === 'closed_deals'
              ? 'Deals & Closures'
              : 'Managed Leads & Internal Activity Timeline'
          }
          subtitle="Select a lead to view customer & owner contacts, log calls/notes, match properties, schedule visits, or close the deal."
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Lead list */}
          <div className="xl:col-span-5 bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A687A]">
                No leads matching this stage.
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
                      Customer: <strong className="text-[#0B1A30]">{lead.customerName}</strong> ·{' '}
                      {lead.locality}
                    </div>
                    <div className="text-[11px] text-[#5A687A] mt-1">
                      Agent: {lead.assignedAgentName || 'Unassigned'}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Lead Workspace */}
          <div className="xl:col-span-7">
            {!activeLead ? (
              <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center text-sm text-[#5A687A]">
                Select a lead from the list to open its CRM card.
              </div>
            ) : (
              <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E6E1]">
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#1155CC]">
                      {activeLead.enquiryCode} · {activeLead.inquiryType}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#0B1A30] mt-0.5">
                      {activeLead.propertyTitle}
                    </h2>
                    <p className="text-xs text-[#5A687A]">
                      {activeLead.locality} · Preferred: {activeLead.preferredDate || 'Flexible'} (
                      {activeLead.durationLabel})
                    </p>
                  </div>
                  <StatusChip
                    label={STAGE_LABELS[activeLead.stage]}
                    tone={stageTone(activeLead.stage)}
                  />
                </div>

                {/* Staff-Only Private Customer & Owner Contacts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E4E6E1] text-xs">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#5A687A]">
                      Customer Contact (Staff Only)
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
                      Owner Contact (Staff Only)
                    </div>
                    <div className="font-semibold text-[#0B1A30] mt-0.5">
                      {activeLead.ownerName}
                    </div>
                    <div className="font-mono text-[#1155CC]">{activeLead.ownerPhone}</div>
                  </div>
                </div>

                {/* Stage Progression + Lead Assignment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A687A] mb-1">
                      Move CRM Stage
                    </label>
                    <select
                      value={activeLead.stage}
                      disabled={busyId === activeLead.id}
                      onChange={(e) =>
                        handleStageUpdate(activeLead.id, e.target.value as CrmLeadStage)
                      }
                      className="w-full px-3 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                    >
                      {CRM_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(actor.role === 'admin' || actor.role === 'ops_manager') && (
                    <div>
                      <label className="block text-xs font-semibold text-[#5A687A] mb-1">
                        Assign Relationship Agent
                      </label>
                      <select
                        value={activeLead.assignedAgentId || ''}
                        disabled={busyId === activeLead.id}
                        onChange={(e) => handleAssign(activeLead.id, e.target.value)}
                        className="w-full px-3 py-2 text-xs font-medium bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                      >
                        <option value="">Select agent...</option>
                        {agents
                          .filter((a) => a.role === 'sales_agent' || a.role === 'ops_manager')
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.title})
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Match Property & Schedule Visit */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#E4E6E1]">
                  <form onSubmit={handleScheduleVisit} className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1A30]">
                      <CalendarPlus className="w-3.5 h-3.5 text-[#1155CC]" />
                      <span>Schedule Property Visit (Sends Limited Slot to Owner)</span>
                    </div>
                    <select
                      value={matchPropId || activeLead.propertyId}
                      onChange={(e) => setMatchPropId(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                    >
                      {properties
                        .filter((p) => p.approvalStatus === 'approved' || p.id === activeLead.propertyId)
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
                        className="px-2.5 py-1.5 text-xs font-mono bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                      />
                      <input
                        type="text"
                        value={visitSlot}
                        onChange={(e) => setVisitSlot(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busyId === activeLead.id}
                      className="w-full py-2 text-xs font-semibold text-white bg-[#1155CC] hover:bg-[#0B1A30] rounded-lg cursor-pointer"
                    >
                      Send Visit Slot Request
                    </button>
                  </form>

                  <form onSubmit={handleAddNote} className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1A30]">
                      <MessageSquarePlus className="w-3.5 h-3.5 text-[#1155CC]" />
                      <span>Internal Activity Log (Hidden from Customer &amp; Owner)</span>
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
                      placeholder="Log call outcome, owner availability check, or negotiation note..."
                      className="w-full px-3 py-1.5 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={busyId === activeLead.id}
                      className="w-full py-2 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg cursor-pointer"
                    >
                      Add Internal Timeline Entry
                    </button>
                  </form>
                </div>

                {/* Internal Timeline Feed */}
                <div className="pt-3 border-t border-[#E4E6E1] space-y-2.5">
                  <div className="text-xs font-semibold text-[#0B1A30]">
                    Internal Lead Activity Timeline
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto panel-scrollbar pr-1">
                    {(activeLead.internalTimeline ?? [])
                      .slice()
                      .reverse()
                      .map((entry) => (
                        <div
                          key={entry.id}
                          className="p-3 rounded-lg bg-[#FAFAF7] border border-[#E4E6E1] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#5A687A]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#0B1A30]">
                              <PhoneCall className="w-3 h-3 text-[#1155CC]" />
                              {entry.actorName} ({entry.kind})
                            </span>
                            <span className="font-mono">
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
      </div>
    );
  }

  // ── 3. APPOINTMENTS OVERSIGHT ──
  if (activeTab === 'appointments') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Schedule Oversight"
          title="Managed Appointments & Property Visits"
          subtitle="Track owner confirmations and coordinate relationship agent escorts."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-[11px] font-mono uppercase tracking-wider text-[#5A687A]">
                  <th className="py-2.5 px-4">Enquiry</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Property</th>
                  <th className="py-2.5 px-4">Proposed Slot</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1]">
                {appointments.map((apt) => (
                  <tr key={apt.id}>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1155CC]">
                      {apt.enquiryCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0B1A30]">{apt.customerName}</div>
                      <div className="font-mono text-xs text-[#5A687A]">{apt.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0B1A30]">{apt.propertyTitle}</div>
                      <div className="text-xs text-[#5A687A]">{apt.locality}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {apt.proposedDate} · {apt.proposedSlot}
                    </td>
                    <td className="py-3 px-4">
                      <StatusChip
                        label={apt.status.replace('_', ' ')}
                        tone={apt.status === 'confirmed' ? 'green' : 'amber'}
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

  // ── 4. PROPERTY INVENTORY LISTINGS BY VERTICAL ──
  if (
    activeTab === 'all_properties' ||
    activeTab === 'rental_properties' ||
    activeTab === 'pg_coliving' ||
    activeTab === 'properties_sale'
  ) {
    const filteredProps = properties.filter((p) => {
      if (activeTab === 'rental_properties') return p.listingType === 'rental';
      if (activeTab === 'pg_coliving') return p.listingType === 'pg';
      if (activeTab === 'properties_sale') return p.listingType === 'sale';
      return true;
    });

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Property Management"
          title={
            activeTab === 'rental_properties'
              ? 'Rental Properties'
              : activeTab === 'pg_coliving'
              ? 'PG & Co-living Spaces'
              : activeTab === 'properties_sale'
              ? 'Properties for Sale'
              : 'All Properties Inventory'
          }
          subtitle="Shared properties schema with listing_type specialization across stays, rentals, PGs, and land sales."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-[11px] font-mono uppercase tracking-wider text-[#5A687A]">
                  <th className="py-2.5 px-4">Property</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Owner</th>
                  <th className="py-2.5 px-4">Rate</th>
                  <th className="py-2.5 px-4">Approval</th>
                  <th className="py-2.5 px-4">Inventory Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1]">
                {filteredProps.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0B1A30]">{p.title}</div>
                      <div className="text-xs text-[#5A687A]">{p.locality}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs uppercase text-[#5A687A]">
                      {p.listingType}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#334155]">{p.host.name}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold tabular-nums">
                      {formatListingRateLine(p.rate, p.cadence)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusChip
                        label={p.approvalStatus.replace(/_/g, ' ')}
                        tone={approvalTone(p.approvalStatus)}
                      />
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5A687A]">
                      {p.pgDetails
                        ? `${p.pgDetails.occupiedBeds}/${p.pgDetails.totalBeds} beds occupied`
                        : p.saleDetails
                        ? `${p.saleDetails.ownershipType} · ${p.saleDetails.plotSizeLabel}`
                        : p.rentalDetails
                        ? `${p.rentalDetails.furnishing} · ${p.rentalDetails.leaseDuration}`
                        : p.status}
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

  // ── 5. BUSINESS (ADMIN / FOUNDER ONLY: REVENUE & COMMISSIONS) ──
  if (activeTab === 'revenue' || activeTab === 'commissions') {
    if (actor.role !== 'admin') {
      return (
        <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center space-y-2">
          <ShieldAlert className="w-6 h-6 text-[#D97706] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#0B1A30]">Restricted Section</h2>
          <p className="text-sm text-[#5A687A]">
            Platform-wide revenue and commission controls are restricted to Admin / Founder accounts.
          </p>
        </div>
      );
    }

    const closedRevenue = deals
      .filter((d) => d.outcome === 'closed_won')
      .reduce((acc, d) => acc + d.commissionAmount, 0);
    const pipelineCommission = deals
      .filter((d) => d.outcome === 'negotiating')
      .reduce((acc, d) => acc + d.commissionAmount, 0);

    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Founder Financial Ledger"
          title={activeTab === 'commissions' ? 'Commissions & Settlements' : 'Revenue Analytics'}
          subtitle="Track closed rental/sales values, Asquid platform commissions, and settlement status."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <KpiTile label="Realized Commission" value={formatINR(closedRevenue)} />
          <KpiTile label="Negotiating Pipeline" value={formatINR(pipelineCommission)} />
          <KpiTile label="Total Recorded Deals" value={deals.length} />
        </div>
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-[11px] font-mono uppercase tracking-wider text-[#5A687A]">
                  <th className="py-2.5 px-4">Deal</th>
                  <th className="py-2.5 px-4">Property</th>
                  <th className="py-2.5 px-4 text-right">Deal Value</th>
                  <th className="py-2.5 px-4 text-right">Commission</th>
                  <th className="py-2.5 px-4">Outcome</th>
                  <th className="py-2.5 px-4">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1]">
                {deals.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4 font-mono text-xs text-[#1155CC]">{d.enquiryCode}</td>
                    <td className="py-3 px-4 font-medium text-[#0B1A30]">{d.propertyTitle}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(d.dealValue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatINR(d.commissionAmount)} ({d.commissionRatePct}%)
                    </td>
                    <td className="py-3 px-4">
                      <StatusChip
                        label={d.outcome.replace('_', ' ')}
                        tone={d.outcome === 'closed_won' ? 'green' : 'amber'}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={d.paymentStatus}
                        onChange={async (e) => {
                          await apiUpdateDealPayment(
                            d.id,
                            e.target.value as 'pending' | 'partial' | 'paid'
                          );
                          await refreshWorkspace();
                        }}
                        className="px-2.5 py-1 text-xs bg-[#FAFAF7] border border-[#E4E6E1] rounded-md"
                      >
                        <option value="pending">Pending</option>
                        <option value="partial">Partial</option>
                        <option value="paid">Paid</option>
                      </select>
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

  // ── 6. CUSTOMERS / OWNERS / STAFF & PERMISSIONS / AUDIT LOG / CONFIG ──
  if (activeTab === 'customers' || activeTab === 'property_owners') {
    const list = activeTab === 'customers' ? customers : owners;
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Directory"
          title={activeTab === 'customers' ? 'Customers Database' : 'Property Owners Directory'}
          subtitle="Restricted to internal Operations & Admin accounts."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] text-[11px] font-mono uppercase tracking-wider text-[#5A687A]">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Contact</th>
                <th className="py-2.5 px-4">Location / Hub</th>
                <th className="py-2.5 px-4">KYC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6E1]">
              {list.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#0B1A30]">{u.name}</div>
                    <div className="text-xs text-[#5A687A]">{u.title}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs text-[#1155CC]">{u.phone}</div>
                    <div className="text-xs text-[#5A687A]">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#334155]">{u.town}</td>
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
    );
  }

  if (activeTab === 'staff_permissions') {
    if (actor.role !== 'admin') {
      return (
        <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 text-center text-sm text-[#5A687A]">
          Role management and permissions are restricted to Super Admin / Founder.
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="RBAC Matrix"
          title="Staff & Permissions Architecture"
          subtitle="Six-role access boundary enforced across Express API routes (super_admin reserved for Founder)."
        />

        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono uppercase tracking-wider text-[#5A687A]">
                  <th className="py-2.5 px-4">Account</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Scope</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1]">
                {allUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-[#0B1A30]">{u.name}</div>
                      <div className="text-[#5A687A]">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono">
                      {u.role}
                      {u.isSuperAdmin ? ' (super_admin)' : ''}
                    </td>
                    <td className="py-2.5 px-4 text-[#334155]">{u.title}</td>
                    <td className="py-2.5 px-4">
                      <StatusChip label={u.active ? 'Active' : 'Disabled'} tone="green" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E6E1] font-display text-sm font-semibold text-[#0B1A30]">
            6-Role Capability Matrix
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E6E1] bg-[#FAFAF7] font-mono uppercase tracking-wider text-[#5A687A]">
                  <th className="py-2.5 px-4">Capability</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Owner</th>
                  <th className="py-2.5 px-3">Sales Agent</th>
                  <th className="py-2.5 px-3">Verifier</th>
                  <th className="py-2.5 px-3">Ops Mgr</th>
                  <th className="py-2.5 px-3">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6E1]">
                {PERMISSION_MATRIX_ROWS.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-2.5 px-4 font-medium text-[#0B1A30]">{row.capability}</td>
                    <td className="py-2.5 px-3 text-[#5A687A]">{row.customer}</td>
                    <td className="py-2.5 px-3 text-[#5A687A]">{row.owner}</td>
                    <td className="py-2.5 px-3 text-[#5A687A]">{row.salesAgent}</td>
                    <td className="py-2.5 px-3 text-[#5A687A]">{row.verifier}</td>
                    <td className="py-2.5 px-3 text-[#5A687A]">{row.opsManager}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#1155CC]">{row.admin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'activity_log') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Security & Governance"
          title="Administrative Activity & Audit Log"
          subtitle="Tracks lead assignments, verifications, stage changes, and deal closures."
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#1155CC]">{log.action}</span>
                  <span className="text-[#5A687A]">· Target {log.targetId}</span>
                </div>
                <div className="text-[#0B1A30] mt-0.5">{log.details}</div>
              </div>
              <div className="text-right text-[#5A687A] shrink-0">
                <div>{log.actorName} ({log.actorRole})</div>
                <div className="font-mono">
                  {new Date(log.timestamp).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'reports' || activeTab === 'support_tickets') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Quality & Support"
          title={activeTab === 'reports' ? 'Flagged Listing Reports' : 'Support Tickets'}
        />
        <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
          {(activeTab === 'reports' ? reports : tickets).length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A687A]">Queue is clean.</div>
          ) : activeTab === 'reports' ? (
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
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="p-4 flex justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[#0B1A30]">
                    {t.id} · {t.subject}
                  </div>
                  <div className="text-[#5A687A]">
                    From {t.userName} ({t.userRole}) — {t.message}
                  </div>
                </div>
                <StatusChip label={t.status.replace('_', ' ')} tone="amber" />
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'locations' || activeTab === 'categories' || activeTab === 'settings') {
    return (
      <div className="space-y-5">
        <SectionHeader
          eyebrow="Platform Configuration"
          title={
            activeTab === 'locations'
              ? 'Active Sikkim & Darjeeling Hubs'
              : activeTab === 'categories'
              ? 'Marketplace Categories'
              : 'Asquid Platform Settings'
          }
        />
        {activeTab === 'locations' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SIKKIM_CLUSTERS.map((c) => (
              <div key={c.id} className="bg-white border border-[#E4E6E1] rounded-xl p-4 space-y-1.5">
                <div className="font-display text-base font-semibold text-[#0B1A30]">{c.name}</div>
                <div className="text-xs text-[#5A687A]">{c.tagline}</div>
                <div className="text-xs text-[#334155] pt-1">
                  Localities: {c.localities.join(', ')}
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'categories' ? (
          <div className="bg-white border border-[#E4E6E1] rounded-xl divide-y divide-[#E4E6E1]">
            {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((k) => (
              <div key={k} className="p-4 flex items-center justify-between text-sm">
                <span className="font-semibold text-[#0B1A30]">{CATEGORY_LABELS[k]}</span>
                <span className="font-mono text-xs text-[#5A687A]">{k}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 text-sm text-[#334155] space-y-2">
            <div className="font-semibold text-[#0B1A30]">Prototype Mode Configuration</div>
            <p className="text-xs text-[#5A687A]">
              Enquiries are currently routed into the central Asquid CRM with server-side RBAC redaction active. Connect Firebase Auth or Cloud SQL later to replace the prototype role switcher with live multi-user credentials.
            </p>
          </div>
        )}
      </div>
    );
  }

  // ── 7. DEFAULT: ADMIN / OPS OVERVIEW DASHBOARD & ANALYTICS ──
  const activeListingsCount = properties.filter(
    (p) => p.approvalStatus === 'approved' && p.status === 'Active'
  ).length;
  const pendingVerifyCount = properties.filter(
    (p) =>
      p.approvalStatus === 'pending_verification' ||
      p.approvalStatus === 'pending_admin_approval'
  ).length;
  const openLeadsCount = leads.filter(
    (l) => l.stage !== 'closed_won' && l.stage !== 'closed_lost'
  ).length;
  const closedDealsCount = leads.filter((l) => l.stage === 'closed_won').length;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow={actor.role === 'admin' ? 'ASQUID ADMIN · COMMAND CENTRE' : 'OPERATIONS MANAGER'}
        title={activeTab === 'analytics' ? 'Platform Performance Analytics' : 'Asquid Operations Control'}
        subtitle={
          actor.role === 'admin'
            ? 'Full platform visibility across verified inventory, CRM leads, verification agents, and deal closures.'
            : 'Manage daily leads, assign agents, monitor verification queues, and oversee property visits.'
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile label="Live Verified Listings" value={activeListingsCount} />
        <KpiTile label="Pending Verification / Approval" value={pendingVerifyCount} />
        <KpiTile label="Open CRM Leads" value={openLeadsCount} />
        <KpiTile label="Closed Deals" value={closedDealsCount} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B1A30]">
              Active Lead Queue
            </h2>
            <span className="font-mono text-xs text-[#5A687A]">{leads.length} total</span>
          </div>
          <div className="divide-y divide-[#E4E6E1]">
            {leads.slice(0, 5).map((lead) => (
              <div key={lead.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1155CC]">
                      {lead.enquiryCode}
                    </span>
                    <StatusChip label={STAGE_LABELS[lead.stage]} tone={stageTone(lead.stage)} />
                  </div>
                  <div className="text-sm font-semibold text-[#0B1A30] truncate mt-0.5">
                    {lead.propertyTitle}
                  </div>
                  <div className="text-xs text-[#5A687A]">
                    {lead.customerName} · Agent: {lead.assignedAgentName || 'Unassigned'}
                  </div>
                </div>
                <div className="text-xs text-[#5A687A] shrink-0 font-mono">
                  {lead.locality}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E4E6E1] rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B1A30]">
              Verification &amp; Approval Queue
            </h2>
            <ClipboardCheck className="w-4 h-4 text-[#1155CC]" />
          </div>
          <div className="divide-y divide-[#E4E6E1]">
            {properties
              .filter((p) => p.approvalStatus !== 'approved' || Boolean(p.pendingStatusRequest))
              .slice(0, 5)
              .map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1A30] truncate">{p.title}</div>
                    <div className="text-xs text-[#5A687A]">
                      Owner: {p.host.name} · {p.locality}
                    </div>
                  </div>
                  <StatusChip
                    label={p.approvalStatus.replace(/_/g, ' ')}
                    tone={approvalTone(p.approvalStatus)}
                  />
                </div>
              ))}
            {properties.filter((p) => p.approvalStatus !== 'approved').length === 0 && (
              <div className="p-6 text-center text-xs text-[#5A687A] flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                <span>All submitted properties are verified!</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Verification & Assignment Summary */}
      <div className="bg-white border border-[#E4E6E1] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5A687A]">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#1155CC]" />
          <span>
            Prototype session: <strong className="text-[#0B1A30]">{actor.name}</strong> ({actor.title})
          </span>
        </div>
        <span>Use sidebar tabs to manage properties, leads, verification, or permissions.</span>
      </div>
    </div>
  );
}
