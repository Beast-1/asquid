import type {
  AppointmentRecord,
  CrmEnquiryLead,
  CrmLeadStage,
  DealRecord,
  ListingWorkflowType,
  ManagedProperty,
  SupportTicket,
  UserRole,
  WorkspaceBootstrapPayload,
} from '../types/ecosystem';
import { getSessionKey } from './api';

const ACTIVE_USER_KEY = 'azuresquid_demo_user_id_v1';
const RECENTLY_VIEWED_KEY = 'azuresquid_recently_viewed_v1';

export function getActiveDemoUserId(): string {
  try {
    return localStorage.getItem(ACTIVE_USER_KEY) || 'usr-cust-1';
  } catch {
    return 'usr-cust-1';
  }
}

export function setActiveDemoUserId(userId: string): void {
  try {
    localStorage.setItem(ACTIVE_USER_KEY, userId);
  } catch {
    // ignore storage errors
  }
}

export function getRecentlyViewedIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewedId(listingId: string): void {
  try {
    const prev = getRecentlyViewedIds().filter((id) => id !== listingId);
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify([listingId, ...prev].slice(0, 12)));
  } catch {
    // ignore storage errors
  }
}

function authHeaders(actorId?: string, actorRole?: UserRole): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-asquid-user-id': actorId || getActiveDemoUserId(),
  };
  if (actorRole) {
    headers['x-asquid-role'] = actorRole;
  }
  return headers;
}

export async function apiFetchWorkspaceBootstrap(
  actorId?: string
): Promise<WorkspaceBootstrapPayload> {
  const sessionKey = encodeURIComponent(getSessionKey());
  const res = await fetch(`/api/workspace/bootstrap?sessionKey=${sessionKey}`, {
    headers: authHeaders(actorId),
  });
  if (!res.ok) {
    throw new Error('Failed to load workspace');
  }
  return (await res.json()) as WorkspaceBootstrapPayload;
}

export async function apiCreateManagedEnquiry(payload: {
  listingId: string;
  guestName: string;
  guestWhatsapp?: string;
  inquiryType: string;
  checkInDate?: string;
  durationLabel?: string;
  guestsCount?: number;
  notes?: string;
}): Promise<CrmEnquiryLead> {
  const res = await fetch('/api/enquiries', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not submit enquiry');
  }
  const data = (await res.json()) as { lead: CrmEnquiryLead };
  return data.lead;
}

export async function apiSubmitOwnerProperty(payload: {
  title: string;
  locality: string;
  clusterId: ManagedProperty['clusterId'];
  listingType: ListingWorkflowType;
  rate: number;
  securityDeposit?: number;
  capacityLabel?: string;
  description?: string;
  pgRoomType?: string;
  pgTotalBeds?: number;
  pgFoodIncluded?: boolean;
  pgGenderPreference?: 'Co-living' | 'Boys' | 'Girls';
  rentalFurnishing?: 'Fully Furnished' | 'Semi-Furnished' | 'Unfurnished';
  saleOwnershipType?: 'Freehold' | 'Sikkim Subject / Parja' | 'Leasehold';
  plotSizeLabel?: string;
  docReference?: string;
}): Promise<ManagedProperty> {
  const res = await fetch('/api/workspace/properties/submit', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Property submission failed');
  }
  const data = (await res.json()) as { property: ManagedProperty };
  return data.property;
}

export async function apiOwnerPropertyAction(
  propertyId: string,
  payload: {
    action: 'update_pg_beds' | 'request_status_change' | 'request_edit' | 'request_removal';
    occupiedBeds?: number;
    totalBeds?: number;
    requestedStatus?: ManagedProperty['pendingStatusRequest'];
    editSummary?: string;
  }
): Promise<ManagedProperty> {
  const res = await fetch(`/api/workspace/properties/${encodeURIComponent(propertyId)}/owner-update`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not update listing');
  }
  const data = (await res.json()) as { property: ManagedProperty };
  return data.property;
}

export async function apiOwnerRespondToVisit(
  appointmentId: string,
  decision: 'confirm' | 'reschedule',
  ownerNote?: string
): Promise<void> {
  const res = await fetch(
    `/api/workspace/appointments/${encodeURIComponent(appointmentId)}/owner-response`,
    {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ decision, ownerNote }),
    }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not respond to visit request');
  }
}

export async function apiVerifyPropertyAction(
  propertyId: string,
  payload: {
    ownerKycStatus?: 'verified' | 'pending' | 'rejected';
    addressVerified?: boolean;
    ownershipDocStatus?: 'verified' | 'pending' | 'rejected';
    verificationNotes?: string;
    rejectionReason?: string;
    decision:
      | 'approve_verification'
      | 'admin_publish'
      | 'request_changes'
      | 'reject'
      | 'suspend'
      | 'approve_status_request';
  }
): Promise<ManagedProperty> {
  const res = await fetch(`/api/workspace/verifications/${encodeURIComponent(propertyId)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Verification update failed');
  }
  const data = (await res.json()) as { property: ManagedProperty };
  return data.property;
}

export async function apiAssignLead(leadId: string, agentId: string): Promise<CrmEnquiryLead> {
  const res = await fetch(`/api/workspace/leads/${encodeURIComponent(leadId)}/assign`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ agentId }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not assign lead');
  }
  const data = (await res.json()) as { lead: CrmEnquiryLead };
  return data.lead;
}

export async function apiUpdateLeadStage(
  leadId: string,
  payload: { stage: CrmLeadStage; internalNote?: string; matchPropertyId?: string }
): Promise<CrmEnquiryLead> {
  const res = await fetch(`/api/workspace/leads/${encodeURIComponent(leadId)}/stage`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not update stage');
  }
  const data = (await res.json()) as { lead: CrmEnquiryLead };
  return data.lead;
}

export async function apiAddLeadNote(
  leadId: string,
  kind: 'call' | 'message' | 'note',
  summary: string
): Promise<CrmEnquiryLead> {
  const res = await fetch(`/api/workspace/leads/${encodeURIComponent(leadId)}/notes`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ kind, summary }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not log CRM note');
  }
  const data = (await res.json()) as { lead: CrmEnquiryLead };
  return data.lead;
}

export async function apiScheduleVisit(payload: {
  leadId: string;
  propertyId: string;
  proposedDate: string;
  proposedSlot: string;
  agentNote?: string;
}): Promise<AppointmentRecord> {
  const res = await fetch('/api/workspace/appointments', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not schedule visit');
  }
  const data = (await res.json()) as { appointment: AppointmentRecord };
  return data.appointment;
}

export async function apiUpdateDealPayment(
  dealId: string,
  paymentStatus: DealRecord['paymentStatus']
): Promise<DealRecord> {
  const res = await fetch(`/api/workspace/deals/${encodeURIComponent(dealId)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ paymentStatus }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not update settlement');
  }
  const data = (await res.json()) as { deal: DealRecord };
  return data.deal;
}

export async function apiCreateSupportTicket(
  subject: string,
  message: string
): Promise<SupportTicket> {
  const res = await fetch('/api/workspace/tickets', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ subject, message }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not submit ticket');
  }
  const data = (await res.json()) as { ticket: SupportTicket };
  return data.ticket;
}

export async function apiAssignVerification(
  propertyId: string,
  operatorId: string
): Promise<ManagedProperty> {
  const res = await fetch(
    `/api/workspace/verifications/${encodeURIComponent(propertyId)}/assign`,
    {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ operatorId }),
    }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not reassign verification task');
  }
  const data = (await res.json()) as { property: ManagedProperty };
  return data.property;
}

export async function apiUpdateSupportTicket(
  ticketId: string,
  payload: { status?: SupportTicket['status']; assignedToId?: string }
): Promise<SupportTicket> {
  const res = await fetch(`/api/workspace/tickets/${encodeURIComponent(ticketId)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not update support ticket');
  }
  const data = (await res.json()) as { ticket: SupportTicket };
  return data.ticket;
}

export async function apiMarkNotificationsRead(): Promise<void> {
  await fetch('/api/workspace/notifications/read', {
    method: 'POST',
    headers: authHeaders(),
  });
}
