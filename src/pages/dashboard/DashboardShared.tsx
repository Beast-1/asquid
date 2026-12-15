import React from 'react';
import { Check, Circle } from 'lucide-react';
import type { CrmEnquiryLead, CrmLeadStage, PropertyApprovalStatus } from '../../types/ecosystem';
import { STAGE_LABELS } from '../../types/ecosystem';

export function StatusChip({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'neutral';
}) {
  const styles: Record<typeof tone, { text: string; dot: string }> = {
    green: { text: 'text-[#15803D]', dot: 'bg-[#16A34A]' },
    amber: { text: 'text-[#B45309]', dot: 'bg-[#D97706]' },
    red: { text: 'text-[#B91C1C]', dot: 'bg-[#DC2626]' },
    blue: { text: 'text-[#1155CC]', dot: 'bg-[#0088FF]' },
    neutral: { text: 'text-[#475569]', dot: 'bg-[#94A3B8]' },
  };
  const palette = styles[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.02em] capitalize whitespace-nowrap ${palette.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function approvalTone(status: PropertyApprovalStatus): 'green' | 'amber' | 'red' | 'blue' | 'neutral' {
  switch (status) {
    case 'approved':
      return 'green';
    case 'pending_verification':
    case 'pending_admin_approval':
    case 'changes_requested':
      return 'amber';
    case 'rejected':
    case 'suspended':
      return 'red';
    case 'rented_or_sold':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function stageTone(stage: CrmLeadStage): 'green' | 'amber' | 'red' | 'blue' | 'neutral' {
  switch (stage) {
    case 'closed_won':
      return 'green';
    case 'owner_availability_check':
    case 'negotiation':
      return 'amber';
    case 'closed_lost':
      return 'red';
    case 'visit_scheduled':
    case 'options_sent':
    case 'agent_contacted':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function KpiTile({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: 'navy' | 'blue' | 'amber' | 'green';
}) {
  const accentText =
    accent === 'blue'
      ? 'text-[#1155CC]'
      : accent === 'amber'
      ? 'text-[#B45309]'
      : accent === 'green'
      ? 'text-[#15803D]'
      : 'text-[#0B1A30]';

  return (
    <div className="bg-white border border-[#E4E6E1] rounded-lg px-4 py-4 sm:px-5 sm:py-4 flex flex-col justify-between">
      <div className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[#5A687A]">
        {label}
      </div>
      <div
        className={`mt-2.5 font-display text-2xl sm:text-[28px] font-bold tabular-nums leading-none ${accentText}`}
      >
        {value}
      </div>
      {hint && <div className="mt-2.5 text-[11px] text-[#5A687A] leading-snug">{hint}</div>}
    </div>
  );
}

/**
 * Customer-facing enquiry milestone tracker card:
 * shows clear milestone progress without exposing internal notes or private owner contacts.
 */
export function CustomerEnquiryTrackerCard({
  lead,
  compact = false,
}: {
  lead: CrmEnquiryLead;
  compact?: boolean;
}) {
  const currentTitle = STAGE_LABELS[lead.stage] || lead.stage;

  return (
    <div className="bg-white border border-[#E4E6E1] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E4E6E1]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tabular-nums text-[#1155CC]">
              {lead.enquiryCode}
            </span>
            <span className="text-[11px] font-mono text-[#5A687A]">
              {new Date(lead.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
          </div>
          <h3 className="font-display text-base font-semibold text-[#0B1A30]">
            {lead.propertyTitle}
          </h3>
          <p className="text-xs text-[#5A687A]">
            {lead.locality} · {lead.inquiryType}
            {lead.preferredDate ? ` · Target: ${lead.preferredDate}` : ''}
          </p>
        </div>

        <StatusChip label={currentTitle} tone={stageTone(lead.stage)} />
      </div>

      <ol className="space-y-3">
        {(compact ? lead.customerSteps.slice(0, 4) : lead.customerSteps).map((step) => (
          <li key={step.stepNumber} className="flex items-start gap-3">
            <span
              className={`mt-0.5 w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 font-mono text-[11px] font-semibold border ${
                step.state === 'completed'
                  ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                  : step.state === 'current'
                  ? 'bg-[#0088FF]/12 text-[#1155CC] border-[#0088FF]'
                  : 'bg-[#FAFAF7] text-[#5A687A] border-[#E4E6E1]'
              }`}
            >
              {step.state === 'completed' ? (
                <Check className="w-3.5 h-3.5" />
              ) : step.state === 'current' ? (
                <Circle className="w-2.5 h-2.5 fill-current" />
              ) : (
                step.stepNumber
              )}
            </span>
            <div className="min-w-0">
              <div
                className={`text-sm font-medium ${
                  step.state === 'pending' ? 'text-[#5A687A]' : 'text-[#0B1A30]'
                }`}
              >
                {step.title}
              </div>
              <p className="text-xs text-[#5A687A] leading-relaxed">{step.subtitle}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="pt-3 border-t border-[#E4E6E1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A687A]">
        <span>
          Relationship Advisor:{' '}
          <strong className="font-medium text-[#0B1A30]">
            {lead.assignedAgentName || 'Asquid Operations Desk'}
          </strong>
        </span>
        <span className="text-[11px]">
          Coordinated via Asquid Operations · Direct owner contact stays private until visit
        </span>
      </div>
    </div>
  );
}

export interface TwoPersonLane {
  domain: string;
  partnerA: string;
  partnerB: string;
  handoffRule: string;
}

export const TWO_PERSON_OPERATING_SPLIT: TwoPersonLane[] = [
  {
    domain: 'Supply Onboarding & Owner KYC',
    partnerA: 'Primary Owner · Field & deed checks, Aadhaar KYC, live publish',
    partnerB: 'Backup coverage during regional travel',
    handoffRule: 'Submitted listings default to Gaurav; re-routable in 1 click',
  },
  {
    domain: 'Inbound Enquiries & Client CRM',
    partnerA: 'Backup on high-value plot sales & deed negotiations',
    partnerB: 'Primary Owner · First call within 2 hrs, match shortlist, follow-ups',
    handoffRule: 'Auto-assigned to Darpan on receipt; escalates to Gaurav for title sales',
  },
  {
    domain: 'Owner Slot Confirmation & Site Visits',
    partnerA: 'Covers Gangtok / East Sikkim physical inspections',
    partnerB: 'Primary Owner · Proposes slots, confirms caretakers & escorted tours',
    handoffRule: 'Owner confirms slot without exposing customer phone numbers',
  },
  {
    domain: 'Deals, Commissions & Governance',
    partnerA: 'Primary Owner · Final settlement confirmation & platform audit log',
    partnerB: 'Tracks deal closures, move-in handover & pipeline progression',
    handoffRule: 'Closed deals auto-generate commission ledger entries',
  },
  {
    domain: 'Customer Support & Flagged Reports',
    partnerA: 'Handles flagged listings & policy suspensions',
    partnerB: 'Primary Owner · Permit questions, reschedules & concierge tickets',
    handoffRule: 'All open tickets visible on both desks until resolved',
  },
];

export const PERMISSION_MATRIX_ROWS: Array<{
  capability: string;
  customer: string;
  owner: string;
  salesAgent: string;
  verifier: string;
  opsManager: string;
  admin: string;
}> = [
  {
    capability: 'Browse public listings',
    customer: 'Yes',
    owner: 'Yes',
    salesAgent: 'Yes',
    verifier: 'Yes',
    opsManager: 'Yes',
    admin: 'Yes',
  },
  {
    capability: 'Verify KYC & property documents',
    customer: 'Own KYC',
    owner: 'Upload own docs',
    salesAgent: '—',
    verifier: 'Approve / Reject',
    opsManager: 'Review & Backup',
    admin: 'Final Publish / Suspend',
  },
  {
    capability: 'See customer & owner private contacts',
    customer: 'Own profile',
    owner: 'Own profile',
    salesAgent: 'Assigned only',
    verifier: 'Owner only',
    opsManager: 'Full CRM access',
    admin: 'Full CRM access',
  },
  {
    capability: 'Manage enquiries, visits & closures',
    customer: 'Track own',
    owner: 'Confirm slots',
    salesAgent: 'Assigned only',
    verifier: '—',
    opsManager: 'Primary Owner',
    admin: 'Full Oversight',
  },
  {
    capability: 'Commission settlement confirmation',
    customer: '—',
    owner: '—',
    salesAgent: '—',
    verifier: '—',
    opsManager: 'View pipeline',
    admin: 'Primary Owner',
  },
];

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E6E1]">
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#1155CC]">
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#0B1A30]">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[#5A687A] max-w-2xl leading-relaxed">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
