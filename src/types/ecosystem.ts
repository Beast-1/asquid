import type { PropertyListing, SikkimClusterId } from './property';

export type UserRole =
  | 'customer'
  | 'owner'
  | 'admin'
  | 'ops_manager'
  | 'verification_agent'
  | 'sales_agent';

export type ListingWorkflowType = 'stay' | 'rental' | 'pg' | 'sale';

export type PropertyApprovalStatus =
  | 'approved'
  | 'pending_verification'
  | 'pending_admin_approval'
  | 'changes_requested'
  | 'rejected'
  | 'suspended'
  | 'rented_or_sold';

export type CrmLeadStage =
  | 'enquiry_received'
  | 'agent_contacted'
  | 'owner_availability_check'
  | 'options_sent'
  | 'visit_scheduled'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost';

export interface EcosystemUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isSuperAdmin?: boolean;
  town: string;
  title: string;
  kycStatus?: 'verified' | 'pending' | 'rejected';
  active: boolean;
}

export interface PropertyVerificationRecord {
  propertyId: string;
  ownerId: string;
  ownerKycStatus: 'verified' | 'pending' | 'rejected';
  addressVerified: boolean;
  ownershipDocStatus: 'verified' | 'pending' | 'rejected';
  docReference: string;
  reviewedByAgentId?: string;
  reviewedByAgentName?: string;
  reviewedAt?: string;
  assignedToId?: string;
  assignedToName?: string;
  rejectionReason?: string;
  verificationNotes: string;
}

export interface PgUnitDetails {
  roomType: string;
  totalBeds: number;
  occupiedBeds: number;
  foodIncluded: boolean;
  genderPreference: 'Co-living' | 'Boys' | 'Girls';
  occupancyMode: 'Single / Twin' | 'Twin / Triple' | 'Single Only';
}

export interface RentalUnitDetails {
  furnishing: 'Fully Furnished' | 'Semi-Furnished' | 'Unfurnished';
  leaseDuration: string;
  depositMonths: number;
}

export interface SaleUnitDetails {
  ownershipType: 'Freehold' | 'Sikkim Subject / Parja' | 'Leasehold';
  areaSqFt: number;
  plotSizeLabel: string;
  propertyStatus: 'Available' | 'Under Offer' | 'Sold';
}

export interface ManagedProperty extends PropertyListing {
  listingType: ListingWorkflowType;
  ownerId: string;
  approvalStatus: PropertyApprovalStatus;
  verification: PropertyVerificationRecord;
  pgDetails?: PgUnitDetails;
  rentalDetails?: RentalUnitDetails;
  saleDetails?: SaleUnitDetails;
  pendingEditSummary?: string;
  pendingStatusRequest?: 'Occupied' | 'Active' | 'Rented / Sold' | 'Remove Listing';
  ownerHidden?: boolean;
}

export interface LeadActivityEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  kind: 'call' | 'message' | 'note' | 'status_change' | 'assignment' | 'appointment';
  summary: string;
  internalOnly: boolean;
}

export interface AppointmentRecord {
  id: string;
  leadId: string;
  enquiryCode: string;
  propertyId: string;
  propertyTitle: string;
  locality: string;
  proposedDate: string;
  proposedSlot: string;
  status: 'pending_owner' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled';
  ownerNote?: string;
  agentNote?: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
}

export interface DealRecord {
  id: string;
  leadId: string;
  enquiryCode: string;
  propertyId: string;
  propertyTitle: string;
  listingType: ListingWorkflowType;
  dealValue: number;
  commissionRatePct: number;
  commissionAmount: number;
  paymentStatus: 'pending' | 'partial' | 'paid';
  outcome: 'negotiating' | 'closed_won' | 'closed_lost';
  closedAt?: string;
}

export interface CrmEnquiryLead {
  id: string;
  enquiryCode: string;
  createdAt: string;
  updatedAt: string;
  propertyId: string;
  propertyTitle: string;
  locality: string;
  clusterId: SikkimClusterId;
  listingType: ListingWorkflowType;
  inquiryType: string;
  preferredDate: string;
  durationLabel: string;
  guestsCount: number;
  customerNotes: string;
  stage: CrmLeadStage;
  followUpDueAt?: string;
  assignedAgentId?: string;
  assignedAgentName?: string;
  matchedPropertyIds: string[];
  // Server-redacted fields: omitted depending on caller role
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone?: string;
  internalTimeline?: LeadActivityEntry[];
  customerSteps: Array<{
    stepNumber: number;
    title: string;
    subtitle: string;
    state: 'completed' | 'current' | 'pending';
  }>;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  category: 'enquiry' | 'visit' | 'verification' | 'system';
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  assignedToId?: string;
  assignedToName?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetId: string;
  details: string;
}

export interface OwnerLimitedVisitRequest {
  id: string;
  enquiryCode: string;
  propertyId: string;
  propertyTitle: string;
  locality: string;
  proposedDate: string;
  proposedSlot: string;
  status: AppointmentRecord['status'];
  ownerNote?: string;
}

export interface OwnerPropertySummary {
  property: ManagedProperty;
  aggregateEnquiriesCount: number;
  upcomingVisitsCount: number;
}

export interface WorkspaceBootstrapPayload {
  actor: EcosystemUser;
  availableDemoUsers: EcosystemUser[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];
  // Customer-scoped data
  customerData?: {
    enquiries: CrmEnquiryLead[];
    appointments: AppointmentRecord[];
    recommendedProperties: PropertyListing[];
    savedIds: string[];
  };
  // Owner-scoped data (strictly no customer PII or internal notes)
  ownerData?: {
    properties: OwnerPropertySummary[];
    visitRequests: OwnerLimitedVisitRequest[];
    metrics: {
      totalSubmitted: number;
      activeCount: number;
      pendingVerificationCount: number;
      inactiveOrClosedCount: number;
      totalEnquiriesAggregate: number;
      upcomingVisitsCount: number;
    };
  };
  // Operations / Staff / Admin data (strictly scoped by role)
  opsData?: {
    properties: ManagedProperty[];
    verifications: PropertyVerificationRecord[];
    leads: CrmEnquiryLead[];
    appointments: AppointmentRecord[];
    agents: EcosystemUser[];
    customers?: EcosystemUser[];
    owners?: EcosystemUser[];
    deals?: DealRecord[];
    auditLogs?: AuditLogEntry[];
    reports?: Array<{ id: string; listingId: string; reason: string; details: string; createdAt: string }>;
    allUsers?: EcosystemUser[];
  };
}

export const ROLE_META: Record<
  UserRole,
  { label: string; badge: string; responsibility: string; shortTag: string }
> = {
  customer: {
    label: 'Customer',
    badge: 'Customer-facing',
    responsibility: 'Search, shortlist, enquire & track managed visits',
    shortTag: 'Customer',
  },
  owner: {
    label: 'Property Owner',
    badge: 'Owner-facing',
    responsibility: 'Submit listings, manage inventory & confirm visit slots',
    shortTag: 'Owner / PG',
  },
  admin: {
    label: 'Partner A · Supply & Governance',
    badge: 'Supply & Revenue',
    responsibility: 'Listing verification, KYC & deed checks, publishing, settlements & audit',
    shortTag: 'Partner A · Admin',
  },
  ops_manager: {
    label: 'Partner B · Client CRM & Visits',
    badge: 'Client & Visits',
    responsibility: 'Inbound enquiries, client calls, site visit scheduling, deals & support',
    shortTag: 'Partner B · CRM',
  },
  verification_agent: {
    label: 'Verification Agent',
    badge: 'Verification queue',
    responsibility: 'Check owner KYC, address & ownership documents',
    shortTag: 'Verifier',
  },
  sales_agent: {
    label: 'Sales / Relationship Agent',
    badge: 'CRM Workspace',
    responsibility: 'Handle leads, check availability, schedule visits & close deals',
    shortTag: 'Sales CRM',
  },
};

export const STAGE_LABELS: Record<CrmLeadStage, string> = {
  enquiry_received: 'Enquiry received',
  agent_contacted: 'Asquid contacted you',
  owner_availability_check: 'Owner confirmation',
  options_sent: 'Options sent',
  visit_scheduled: 'Visit scheduled',
  negotiation: 'Deal progressing',
  closed_won: 'Deal closed',
  closed_lost: 'Closed / Lost',
};
