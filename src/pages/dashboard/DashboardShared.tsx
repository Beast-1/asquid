import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  KeyRound,
  XCircle,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import type { CrmEnquiryLead, CrmLeadStage, PropertyApprovalStatus } from '../../types/ecosystem';
import { STAGE_LABELS } from '../../types/ecosystem';

export function StatusChip({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'neutral';
}) {
  const styles: Record<
    typeof tone,
    { wrap: string; Icon: typeof CheckCircle2 }
  > = {
    green: {
      wrap: 'bg-[#16A34A]/8 text-[#15803D] border-[#16A34A]/20',
      Icon: CheckCircle2,
    },
    amber: {
      wrap: 'bg-[#D97706]/8 text-[#B45309] border-[#D97706]/20',
      Icon: Clock,
    },
    red: {
      wrap: 'bg-[#DC2626]/8 text-[#B91C1C] border-[#DC2626]/20',
      Icon: XCircle,
    },
    blue: {
      wrap: 'bg-[#0088FF]/8 text-[#1155CC] border-[#0088FF]/20',
      Icon: AlertCircle,
    },
    neutral: {
      wrap: 'bg-[#F3F2EC] text-[#475569] border-[#E4E6E1]',
      Icon: Circle,
    },
  };

  const { wrap, Icon } = styles[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize whitespace-nowrap shrink-0 ${wrap}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function approvalTone(
  status: PropertyApprovalStatus
): 'green' | 'amber' | 'red' | 'blue' | 'neutral' {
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

export function stageTone(
  stage: CrmLeadStage
): 'green' | 'amber' | 'red' | 'blue' | 'neutral' {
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
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: 'navy' | 'blue' | 'amber' | 'green';
  icon?: React.ReactNode;
}) {
  const accentText =
    accent === 'blue'
      ? 'text-[#1155CC]'
      : accent === 'amber'
      ? 'text-[#B45309]'
      : accent === 'green'
      ? 'text-[#15803D]'
      : 'text-[#0B1A30]';

  const iconWrap =
    accent === 'blue'
      ? 'bg-[#0088FF]/10 text-[#1155CC]'
      : accent === 'amber'
      ? 'bg-[#D97706]/10 text-[#B45309]'
      : accent === 'green'
      ? 'bg-[#16A34A]/10 text-[#15803D]'
      : 'bg-[#F3F2EC] text-[#0B1A30]';

  return (
    <div className="bg-white border border-[#E4E6E1] rounded-xl p-4 sm:p-5 flex flex-col justify-between transition-colors hover:border-[#0B1A30]/20">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[#5A687A] leading-snug">{label}</span>
        {icon && (
          <span
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${iconWrap}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className={`mt-3 font-display text-2xl sm:text-[28px] font-semibold tabular-nums leading-none tracking-tight ${accentText}`}
      >
        {value}
      </div>
      {hint && <div className="mt-2 text-[11.5px] text-[#5A687A] leading-snug">{hint}</div>}
    </div>
  );
}

export function PropertyThumb({
  src,
  alt,
  className = 'w-14 h-11 rounded-lg',
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#F3F2EC] to-[#E4E6E1] border border-[#E4E6E1] flex items-center justify-center text-[#5A687A] shrink-0`}
        aria-label={alt}
      >
        <Building2 className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`${className} object-cover bg-[#F3F2EC] shrink-0`}
    />
  );
}

export function DashboardEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E4E6E1] rounded-xl p-8 sm:p-10 text-center space-y-3">
      <div className="text-sm font-semibold text-[#0B1A30]">{title}</div>
      <p className="text-xs text-[#5A687A] max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="pt-1">{action}</div>}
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
  const completedCount = lead.customerSteps.filter((s) => s.state === 'completed').length;
  const totalSteps = Math.max(1, lead.customerSteps.length);
  const progressPct = Math.round((completedCount / totalSteps) * 100);

  return (
    <div className="bg-white border border-[#E4E6E1] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E4E6E1]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#5A687A]">
            <span className="font-mono font-semibold tabular-nums text-[#1155CC]">
              {lead.enquiryCode}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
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

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#5A687A]">
          <span>Milestone Progress</span>
          <span className="font-mono tabular-nums font-medium text-[#0B1A30]">
            {completedCount}/{totalSteps} steps ({progressPct}%)
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#F3F2EC] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1155CC] transition-all duration-200"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>
      </div>

      <ol className="space-y-3 pt-1">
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
          Advisor:{' '}
          <strong className="font-medium text-[#0B1A30]">
            {lead.assignedAgentName || 'Asquid Operations Desk'}
          </strong>
        </span>
        <span className="text-[11px]">
          Direct owner contact remains private until visit confirmation
        </span>
      </div>
    </div>
  );
}

export interface HorizontalBarRow {
  id: string;
  label: string;
  value: number;
  secondary?: string;
  colorClass?: string;
  onClick?: () => void;
}

export function HorizontalDistributionBars({
  rows,
  emptyLabel = 'No records available.',
}: {
  rows: HorizontalBarRow[];
  emptyLabel?: string;
}) {
  if (rows.length === 0) {
    return <div className="text-xs text-[#5A687A] py-4">{emptyLabel}</div>;
  }
  const maxVal = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const pct = Math.round((row.value / maxVal) * 100);
        const content = (
          <div className="space-y-1.5 w-full text-left">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#0B1A30] font-medium truncate">{row.label}</span>
              <span className="font-mono tabular-nums text-[#5A687A] shrink-0">
                <strong className="text-[#0B1A30] font-semibold">{row.value}</strong>
                {row.secondary ? ` · ${row.secondary}` : ''}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F3F2EC] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  row.colorClass || 'bg-[#1155CC]'
                }`}
                style={{ width: `${row.value > 0 ? Math.max(4, pct) : 0}%` }}
              />
            </div>
          </div>
        );

        if (row.onClick) {
          return (
            <button
              key={row.id}
              type="button"
              onClick={row.onClick}
              className="w-full block rounded-lg p-1.5 -mx-1.5 hover:bg-[#FAFAF7] transition-colors cursor-pointer"
            >
              {content}
            </button>
          );
        }

        return (
          <div key={row.id} className="w-full">
            {content}
          </div>
        );
      })}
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
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E4E6E1]">
      <div className="space-y-1 min-w-0">
        {eyebrow && (
          <div className="text-xs font-medium text-[#1155CC]">{eyebrow}</div>
        )}
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0B1A30]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[#5A687A] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ChangePasswordCard({
  subtitle = 'Update your password to rotate your active session tokens across browsers.',
}: {
  subtitle?: string;
}) {
  const { changePassword } = useEcosystem();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated. Prior session tokens have been rotated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E4E6E1] rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start gap-2.5 border-b border-[#E4E6E1] pb-3.5">
        <span className="w-8 h-8 rounded-lg bg-[#0B1A30]/6 text-[#0B1A30] inline-flex items-center justify-center shrink-0">
          <KeyRound className="w-4 h-4" />
        </span>
        <div>
          <h3 className="font-display text-base font-semibold text-[#0B1A30]">
            Account Password &amp; Session Rotation
          </h3>
          <p className="text-xs text-[#5A687A] mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="sec-cur-pwd" className="block text-xs font-semibold text-[#0B1A30] mb-1">
            Current Password
          </label>
          <input
            id="sec-cur-pwd"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
          />
        </div>
        <div>
          <label htmlFor="sec-new-pwd" className="block text-xs font-semibold text-[#0B1A30] mb-1">
            New Password
          </label>
          <input
            id="sec-new-pwd"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 characters"
            className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
          />
        </div>
        <div>
          <label htmlFor="sec-conf-pwd" className="block text-xs font-semibold text-[#0B1A30] mb-1">
            Confirm New
          </label>
          <input
            id="sec-conf-pwd"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="w-full h-10 px-3 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
          />
        </div>
      </div>

      {error && <p className="text-xs font-medium text-[#B91C1C]">{error}</p>}
      {success && <p className="text-xs font-medium text-[#15803D]">{success}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          {busy ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </form>
  );
}
