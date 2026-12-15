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
  const styles: Record<typeof tone, string> = {
    green: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
    amber: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
    red: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25',
    blue: 'bg-[#0088FF]/10 text-[#1155CC] border-[#0088FF]/25',
    neutral: 'bg-[#F3F2EC] text-[#334155] border-[#E4E6E1]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${styles[tone]}`}
    >
      {label}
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
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="bg-white border border-[#E4E6E1] rounded-xl p-4 sm:p-5">
      <div className="text-xs font-medium text-[#5A687A]">{label}</div>
      <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-semibold tabular-nums text-[#0B1A30] leading-none">
        {value}
      </div>
      {hint && <div className="mt-2 text-[11px] text-[#5A687A]">{hint}</div>}
    </div>
  );
}

/**
 * Matches the "My enquiry / ASQ-2026-00124" customer-facing stepper card:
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
    <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E4E6E1]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tabular-nums text-[#1155CC]">
              {lead.enquiryCode}
            </span>
            <span className="text-[11px] text-[#5A687A]">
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
    capability: 'Submit / edit property inventory',
    customer: '—',
    owner: 'Own (reapproval)',
    salesAgent: 'On behalf (audited)',
    verifier: '—',
    opsManager: 'Status oversight',
    admin: 'Full control',
  },
  {
    capability: 'See customer phone / database',
    customer: 'Own profile only',
    owner: 'No (redacted)',
    salesAgent: 'Assigned leads only',
    verifier: 'No',
    opsManager: 'Operational leads',
    admin: 'Full access',
  },
  {
    capability: 'See owner phone numbers',
    customer: 'No (redacted)',
    owner: 'Own profile only',
    salesAgent: 'Assigned leads only',
    verifier: 'Verification only',
    opsManager: 'Yes',
    admin: 'Full access',
  },
  {
    capability: 'Internal CRM notes & timeline',
    customer: 'Hidden',
    owner: 'Hidden',
    salesAgent: 'Assigned leads',
    verifier: 'Verification notes only',
    opsManager: 'All operational leads',
    admin: 'Full audit access',
  },
  {
    capability: 'Verify KYC & property documents',
    customer: 'Own KYC',
    owner: 'Upload own docs',
    salesAgent: '—',
    verifier: 'Approve / Reject',
    opsManager: 'Monitor queues',
    admin: 'Final publish / Suspend',
  },
  {
    capability: 'Manage appointments / visits',
    customer: 'View own visits',
    owner: 'Confirm / Reschedule slot',
    salesAgent: 'Schedule & coordinate',
    verifier: '—',
    opsManager: 'Schedule oversight',
    admin: 'Full control',
  },
  {
    capability: 'Staff roles & financial commissions',
    customer: '—',
    owner: '—',
    salesAgent: '—',
    verifier: '—',
    opsManager: 'Restricted',
    admin: 'Super Admin only',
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
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E4E6E1]">
      <div className="space-y-1">
        {eyebrow && (
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1155CC]">
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl font-semibold text-[#0B1A30]">{title}</h1>
        {subtitle && <p className="text-sm text-[#5A687A]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
