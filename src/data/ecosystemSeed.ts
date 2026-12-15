import { INITIAL_PROPERTIES } from './sikkimProperties';
import type { PropertyListing } from '../types/property';
import type {
  AppointmentRecord,
  AuditLogEntry,
  CrmEnquiryLead,
  CrmLeadStage,
  DealRecord,
  EcosystemUser,
  ListingWorkflowType,
  ManagedProperty,
  NotificationItem,
  SupportTicket,
} from '../types/ecosystem';

export const DEMO_USERS: EcosystemUser[] = [
  {
    id: 'usr-cust-1',
    name: 'Rohan Sharma',
    email: 'rohan.sharma@azuresquid.demo',
    phone: '+91 98321 44012',
    role: 'customer',
    town: 'Gangtok · Tadong',
    title: 'Remote Product Designer',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-own-1',
    name: 'Tenzing Dorjee',
    email: 'tenzing.dorjee@azuresquid.demo',
    phone: '+91 98320 11402',
    role: 'owner',
    town: 'Gangtok & Tadong',
    title: 'Property Owner & PG Operator',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-admin-1',
    name: 'Passang Lama',
    email: 'founder@azuresquid.in',
    phone: '+91 98320 99001',
    role: 'admin',
    isSuperAdmin: true,
    town: 'Gangtok HQ',
    title: 'Founder & Super Admin',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-ops-1',
    name: 'Nima Sherpa',
    email: 'nima.ops@azuresquid.in',
    phone: '+91 98320 99002',
    role: 'ops_manager',
    town: 'Gangtok · Namchi',
    title: 'Operations Manager',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-ver-1',
    name: 'Pema Bhutia',
    email: 'pema.verify@azuresquid.in',
    phone: '+91 98320 99003',
    role: 'verification_agent',
    town: 'East & South Sikkim',
    title: 'Senior Verification Agent',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-sales-1',
    name: 'Kiran Rai',
    email: 'kiran.sales@azuresquid.in',
    phone: '+91 98320 99004',
    role: 'sales_agent',
    town: 'Gangtok · Darjeeling',
    title: 'Relationship & Visit Agent',
    kycStatus: 'verified',
    active: true,
  },
];

const EXTRA_CUSTOMERS: EcosystemUser[] = [
  {
    id: 'usr-cust-2',
    name: 'Ananya Verma',
    email: 'ananya.verma@azuresquid.demo',
    phone: '+91 98114 78210',
    role: 'customer',
    town: 'Bengaluru → Namchi',
    title: 'University Scholar',
    kycStatus: 'verified',
    active: true,
  },
  {
    id: 'usr-cust-3',
    name: 'Siddharth Bose',
    email: 'siddharth.b@azuresquid.demo',
    phone: '+91 98302 55918',
    role: 'customer',
    town: 'Kolkata → Darjeeling',
    title: 'Hospitality Investor',
    kycStatus: 'pending',
    active: true,
  },
];

const EXTRA_OWNERS: EcosystemUser[] = [
  {
    id: 'usr-own-2',
    name: 'Karma Choden',
    email: 'karma.choden@azuresquid.demo',
    phone: '+91 97331 44209',
    role: 'owner',
    town: 'Pelling · West Sikkim',
    title: 'Homestay & Heritage Custodian',
    kycStatus: 'verified',
    active: true,
  },
];

export const INITIAL_ECOSYSTEM_USERS: EcosystemUser[] = [
  ...DEMO_USERS,
  ...EXTRA_CUSTOMERS,
  ...EXTRA_OWNERS,
];

export function inferListingType(p: PropertyListing): ListingWorkflowType {
  if (p.category === 'pg') return 'pg';
  if (p.cadence === 'sale' || p.category === 'plot') return 'sale';
  if (p.cadence === 'night') return 'stay';
  return 'rental';
}

export function buildCustomerSteps(stage: CrmLeadStage): CrmEnquiryLead['customerSteps'] {
  const rankMap: Record<CrmLeadStage, number> = {
    enquiry_received: 1,
    agent_contacted: 2,
    owner_availability_check: 3,
    options_sent: 3,
    visit_scheduled: 4,
    negotiation: 5,
    closed_won: 6,
    closed_lost: 5,
  };
  const rank = rankMap[stage];

  const steps: Array<{ num: number; title: string; subtitle: string }> = [
    { num: 1, title: 'Enquiry received', subtitle: 'Your request has been received by Asquid CRM.' },
    { num: 2, title: 'Asquid contacted you', subtitle: 'Your requirements have been discussed.' },
    { num: 3, title: 'Availability confirmation', subtitle: 'Checking availability with property owner.' },
    { num: 4, title: 'Property visit', subtitle: stage === 'visit_scheduled' ? 'Visit slot coordinated with owner.' : 'Pending scheduling.' },
  ];

  if (stage === 'negotiation' || stage === 'closed_won' || stage === 'closed_lost') {
    steps.push({
      num: 5,
      title: stage === 'closed_won' ? 'Deal completed' : stage === 'closed_lost' ? 'Enquiry closed' : 'Deal progressing',
      subtitle:
        stage === 'closed_won'
          ? 'Booking / handover finalized through Asquid.'
          : stage === 'closed_lost'
          ? 'Marked closed—browse alternative verified spaces.'
          : 'Terms & documentation progressing.',
    });
  }

  return steps.map((s) => ({
    stepNumber: s.num,
    title: s.title,
    subtitle: s.subtitle,
    state: s.num < rank ? 'completed' : s.num === rank ? 'current' : 'pending',
  }));
}

export function buildInitialManagedProperties(): ManagedProperty[] {
  const base: ManagedProperty[] = INITIAL_PROPERTIES.map((prop, index) => {
    const listingType = inferListingType(prop);
    const ownerId = index % 3 === 0 || prop.id.includes('tadong') || prop.id.includes('deorali') || prop.id.includes('gangtok')
      ? 'usr-own-1'
      : 'usr-own-2';

    return {
      ...prop,
      listingType,
      ownerId,
      approvalStatus: 'approved',
      verification: {
        propertyId: prop.id,
        ownerId,
        ownerKycStatus: 'verified',
        addressVerified: true,
        ownershipDocStatus: 'verified',
        docReference: listingType === 'sale' ? 'Parja / Khatiyan Deed #SK-882' : 'Trade License & Aadhaar KYC',
        reviewedByAgentId: 'usr-ver-1',
        reviewedByAgentName: 'Pema Bhutia',
        reviewedAt: '2026-12-02T10:15:00.000Z',
        verificationNotes: 'On-ground inspection and host KYC verified.',
      },
      ...(listingType === 'pg'
        ? {
            pgDetails: {
              roomType: 'Twin Sharing & Private Desk Room',
              totalBeds: 12,
              occupiedBeds: 8,
              foodIncluded: Boolean(prop.mealsIncluded),
              genderPreference: prop.id.includes('scholar') ? 'Girls' : 'Co-living',
              occupancyMode: 'Single / Twin',
            },
          }
        : {}),
      ...(listingType === 'rental'
        ? {
            rentalDetails: {
              furnishing: 'Fully Furnished',
              leaseDuration: '11 months renewable',
              depositMonths: prop.securityDeposit > 0 ? 1 : 0,
            },
          }
        : {}),
      ...(listingType === 'sale'
        ? {
            saleDetails: {
              ownershipType: prop.docsStatus?.toLowerCase().includes('freehold') ? 'Freehold' : 'Sikkim Subject / Parja',
              areaSqFt: prop.areaSqFt ?? 2400,
              plotSizeLabel: prop.plotSizeLabel ?? '4.5 Decimals',
              propertyStatus: 'Available',
            },
          }
        : {}),
    };
  });

  // Add one realistic pending verification listing for Verification Agent + Admin queues
  base.unshift({
    id: 'prop-namchi-2bhk-pending',
    slug: 'namchi-2bhk-apartment-pending',
    title: '2 BHK Sunny Ridge Apartment · Namchi',
    subtitle: '2 BHK furnished floor overlooking Namchi Central Park with covered parking',
    category: 'residential',
    vertical: 'monthly',
    clusterId: 'south-sikkim',
    locality: 'Namchi',
    subLocality: 'Upper Kazitar',
    elevationFt: 4310,
    rate: 16500,
    cadence: 'month',
    securityDeposit: 16500,
    depositNote: '1 month refundable security deposit · Zero brokerage',
    minimumStay: '6 months',
    capacityLabel: '2 BHK · Family / Remote Team',
    bedrooms: 2,
    areaSqFt: 1080,
    distanceTag: '8 min walk to Namchi Central Chowk',
    zeroBrokerage: true,
    imageUrl: INITIAL_PROPERTIES[5].imageUrl,
    secondaryImages: INITIAL_PROPERTIES[5].secondaryImages,
    amenities: ['Mountain View', 'High-Speed Fiber Wifi', 'Room Heater/Geyser Available', 'Parking Accessible'],
    fiberSpeedMbps: 100,
    trustBadges: ['Verified Local Host'],
    host: {
      name: 'Tenzing Dorjee',
      town: 'Gangtok & Namchi',
      headline: 'Hosted by Tenzing Dorjee',
      isSuperhost: true,
      yearsHosting: 6,
      languages: ['English', 'Nepali', 'Hindi'],
      whatsappNumber: '919832011402',
      bio: 'Local Sikkim property custodian managing family residences across Gangtok and Namchi.',
      responseTime: 'Usually responds within 20 mins',
    },
    houseRules: ['Quiet hours after 10:30 PM', '11-month agreement with KYC verification'],
    transitDistance: '15 min from Namchi Helipad · 108 km from NJP',
    description:
      'Newly painted 2 BHK corner apartment in Upper Kazitar, Namchi with dual balconies, solar water geyser, and dedicated 4-wheeler parking.',
    latitude: 27.167,
    longitude: 88.365,
    status: 'Seasonal Pause',
    featured: false,
    createdAt: '2026-12-13T11:20:00.000Z',
    listingType: 'rental',
    ownerId: 'usr-own-1',
    approvalStatus: 'pending_verification',
    verification: {
      propertyId: 'prop-namchi-2bhk-pending',
      ownerId: 'usr-own-1',
      ownerKycStatus: 'verified',
      addressVerified: false,
      ownershipDocStatus: 'pending',
      docReference: 'Namchi Municipal Tax Receipt + Utility Bill #NM-409',
      verificationNotes: 'Awaiting field verification agent inspection of Namchi utility bill and road width.',
    },
    rentalDetails: {
      furnishing: 'Semi-Furnished',
      leaseDuration: '11 months',
      depositMonths: 1,
    },
  });

  return base;
}

export const INITIAL_CRM_LEADS: CrmEnquiryLead[] = [
  {
    id: 'lead-124',
    enquiryCode: 'ASQ-2026-00124',
    createdAt: '2026-12-14T08:30:00.000Z',
    updatedAt: '2026-12-14T15:10:00.000Z',
    propertyId: 'prop-namchi-2bhk-pending',
    propertyTitle: '2 BHK Apartment · Namchi',
    locality: 'Namchi',
    clusterId: 'south-sikkim',
    listingType: 'rental',
    inquiryType: 'Monthly / PG Inquiry',
    preferredDate: '2026-12-22',
    durationLabel: '11 months',
    guestsCount: 2,
    customerNotes: 'Looking for sunlit south-facing 2 BHK near Namchi Chowk with 100 Mbps fiber.',
    stage: 'owner_availability_check',
    followUpDueAt: '2026-12-15T11:00:00.000Z',
    assignedAgentId: 'usr-sales-1',
    assignedAgentName: 'Kiran Rai',
    matchedPropertyIds: ['prop-namchi-2bhk-pending', 'prop-namchi-workation'],
    customerId: 'usr-cust-1',
    customerName: 'Rohan Sharma',
    customerPhone: '+91 98321 44012',
    customerEmail: 'rohan.sharma@azuresquid.demo',
    ownerId: 'usr-own-1',
    ownerName: 'Tenzing Dorjee',
    ownerPhone: '+91 98320 11402',
    internalTimeline: [
      {
        id: 'act-1',
        timestamp: '2026-12-14T08:30:00.000Z',
        actorId: 'usr-cust-1',
        actorName: 'Rohan Sharma',
        actorRole: 'customer',
        kind: 'status_change',
        summary: 'Submitted enquiry via Azure Squid Marketplace for 2 BHK Apartment · Namchi.',
        internalOnly: false,
      },
      {
        id: 'act-2',
        timestamp: '2026-12-14T09:05:00.000Z',
        actorId: 'usr-ops-1',
        actorName: 'Nima Sherpa',
        actorRole: 'ops_manager',
        kind: 'assignment',
        summary: 'Assigned lead ASQ-2026-00124 to Kiran Rai (Sales Agent).',
        internalOnly: true,
      },
      {
        id: 'act-3',
        timestamp: '2026-12-14T11:45:00.000Z',
        actorId: 'usr-sales-1',
        actorName: 'Kiran Rai',
        actorRole: 'sales_agent',
        kind: 'call',
        summary: 'Called customer (6 mins). Budget ₹16k–₹18k/mo, move-in Dec 22. Needs dedicated work desk.',
        internalOnly: true,
      },
      {
        id: 'act-4',
        timestamp: '2026-12-14T15:10:00.000Z',
        actorId: 'usr-sales-1',
        actorName: 'Kiran Rai',
        actorRole: 'sales_agent',
        kind: 'note',
        summary: 'Sent availability check request to owner Tenzing Dorjee for Dec 17 site visit.',
        internalOnly: true,
      },
    ],
    customerSteps: buildCustomerSteps('owner_availability_check'),
  },
  {
    id: 'lead-125',
    enquiryCode: 'ASQ-2026-00125',
    createdAt: '2026-12-13T14:20:00.000Z',
    updatedAt: '2026-12-14T13:00:00.000Z',
    propertyId: 'prop-tadong-pg-scholar',
    propertyTitle: 'Tadong Campus Scholar PG (Girls)',
    locality: 'Gangtok (Tadong)',
    clusterId: 'east-sikkim',
    listingType: 'pg',
    inquiryType: 'Monthly / PG Inquiry',
    preferredDate: '2026-12-18',
    durationLabel: '6 months',
    guestsCount: 1,
    customerNotes: 'Need twin-sharing bed with morning & evening home meals near Sikkim University.',
    stage: 'visit_scheduled',
    followUpDueAt: '2026-12-16T10:30:00.000Z',
    assignedAgentId: 'usr-sales-1',
    assignedAgentName: 'Kiran Rai',
    matchedPropertyIds: ['prop-tadong-pg-scholar', 'prop-deorali-pg-pro'],
    customerId: 'usr-cust-2',
    customerName: 'Ananya Verma',
    customerPhone: '+91 98114 78210',
    customerEmail: 'ananya.verma@azuresquid.demo',
    ownerId: 'usr-own-1',
    ownerName: 'Tenzing Dorjee',
    ownerPhone: '+91 98320 11402',
    internalTimeline: [
      {
        id: 'act-5',
        timestamp: '2026-12-13T14:20:00.000Z',
        actorId: 'usr-cust-2',
        actorName: 'Ananya Verma',
        actorRole: 'customer',
        kind: 'status_change',
        summary: 'Enquired on Tadong Campus Scholar PG.',
        internalOnly: false,
      },
      {
        id: 'act-6',
        timestamp: '2026-12-14T13:00:00.000Z',
        actorId: 'usr-sales-1',
        actorName: 'Kiran Rai',
        actorRole: 'sales_agent',
        kind: 'appointment',
        summary: 'Visit scheduled for Dec 16, 2:30 PM. Owner confirmed 4 vacant beds remain.',
        internalOnly: true,
      },
    ],
    customerSteps: buildCustomerSteps('visit_scheduled'),
  },
  {
    id: 'lead-126',
    enquiryCode: 'ASQ-2026-00126',
    createdAt: '2026-12-12T09:10:00.000Z',
    updatedAt: '2026-12-14T16:40:00.000Z',
    propertyId: 'prop-gangtok-workation',
    propertyTitle: 'Sichey Ridge Fiber Workation Suite',
    locality: 'Gangtok (Sichey)',
    clusterId: 'east-sikkim',
    listingType: 'stay',
    inquiryType: 'Book Stay Dates',
    preferredDate: '2026-12-20',
    durationLabel: '3 weeks',
    guestsCount: 1,
    customerNotes: 'Checking fiber upload stability for daily Figma & video syncs.',
    stage: 'negotiation',
    followUpDueAt: '2026-12-15T16:00:00.000Z',
    assignedAgentId: 'usr-sales-1',
    assignedAgentName: 'Kiran Rai',
    matchedPropertyIds: ['prop-gangtok-workation'],
    customerId: 'usr-cust-1',
    customerName: 'Rohan Sharma',
    customerPhone: '+91 98321 44012',
    customerEmail: 'rohan.sharma@azuresquid.demo',
    ownerId: 'usr-own-1',
    ownerName: 'Tenzing Dorjee',
    ownerPhone: '+91 98320 11402',
    internalTimeline: [
      {
        id: 'act-7',
        timestamp: '2026-12-14T16:40:00.000Z',
        actorId: 'usr-sales-1',
        actorName: 'Kiran Rai',
        actorRole: 'sales_agent',
        kind: 'message',
        summary: 'Owner offered 15% weekly discount for 21-night remote work stay. Waiting customer confirmation.',
        internalOnly: true,
      },
    ],
    customerSteps: buildCustomerSteps('negotiation'),
  },
  {
    id: 'lead-123',
    enquiryCode: 'ASQ-2026-00123',
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-11T17:30:00.000Z',
    propertyId: 'prop-ranka-terraced-plot',
    propertyTitle: '5.5 Decimal Terraced Plot · Ranka',
    locality: 'Gangtok (Ranka)',
    clusterId: 'east-sikkim',
    listingType: 'sale',
    inquiryType: 'Plot / Home Valuation & Visit',
    preferredDate: '2026-12-10',
    durationLabel: 'Title review & closure',
    guestsCount: 2,
    customerNotes: 'Interested in road-touch plot for boutique tea villa.',
    stage: 'closed_won',
    assignedAgentId: 'usr-sales-1',
    assignedAgentName: 'Kiran Rai',
    matchedPropertyIds: ['prop-ranka-terraced-plot'],
    customerId: 'usr-cust-3',
    customerName: 'Siddharth Bose',
    customerPhone: '+91 98302 55918',
    customerEmail: 'siddharth.b@azuresquid.demo',
    ownerId: 'usr-own-2',
    ownerName: 'Karma Choden',
    ownerPhone: '+91 97331 44209',
    internalTimeline: [
      {
        id: 'act-8',
        timestamp: '2026-12-11T17:30:00.000Z',
        actorId: 'usr-sales-1',
        actorName: 'Kiran Rai',
        actorRole: 'sales_agent',
        kind: 'status_change',
        summary: 'Token advance closed after surveyor walkthrough. Commission invoice settled.',
        internalOnly: true,
      },
    ],
    customerSteps: buildCustomerSteps('closed_won'),
  },
];

export const INITIAL_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: 'apt-101',
    leadId: 'lead-124',
    enquiryCode: 'ASQ-2026-00124',
    propertyId: 'prop-namchi-2bhk-pending',
    propertyTitle: '2 BHK Apartment · Namchi',
    locality: 'Namchi',
    proposedDate: '2026-12-17',
    proposedSlot: '11:30 AM – 12:15 PM',
    status: 'pending_owner',
    agentNote: 'Requested owner gate key confirmation for Dec 17 morning walkthrough.',
    customerId: 'usr-cust-1',
    customerName: 'Rohan Sharma',
    customerPhone: '+91 98321 44012',
  },
  {
    id: 'apt-102',
    leadId: 'lead-125',
    enquiryCode: 'ASQ-2026-00125',
    propertyId: 'prop-tadong-pg-scholar',
    propertyTitle: 'Tadong Campus Scholar PG (Girls)',
    locality: 'Gangtok (Tadong)',
    proposedDate: '2026-12-16',
    proposedSlot: '2:30 PM – 3:15 PM',
    status: 'confirmed',
    ownerNote: 'Caretaker available at gate from 2:15 PM.',
    agentNote: 'Escorted visit confirmed with Kiran Rai.',
    customerId: 'usr-cust-2',
    customerName: 'Ananya Verma',
    customerPhone: '+91 98114 78210',
  },
];

export const INITIAL_DEALS: DealRecord[] = [
  {
    id: 'deal-201',
    leadId: 'lead-123',
    enquiryCode: 'ASQ-2026-00123',
    propertyId: 'prop-ranka-terraced-plot',
    propertyTitle: '5.5 Decimal Terraced Plot · Ranka',
    listingType: 'sale',
    dealValue: 3800000,
    commissionRatePct: 2,
    commissionAmount: 76000,
    paymentStatus: 'paid',
    outcome: 'closed_won',
    closedAt: '2026-12-11T17:30:00.000Z',
  },
  {
    id: 'deal-202',
    leadId: 'lead-126',
    enquiryCode: 'ASQ-2026-00126',
    propertyId: 'prop-gangtok-workation',
    propertyTitle: 'Sichey Ridge Fiber Workation Suite',
    listingType: 'stay',
    dealValue: 48000,
    commissionRatePct: 8,
    commissionAmount: 3840,
    paymentStatus: 'pending',
    outcome: 'negotiating',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    userId: 'usr-cust-1',
    title: 'Availability check in progress · ASQ-2026-00124',
    body: 'Kiran Rai has contacted the owner of 2 BHK Apartment · Namchi to confirm Dec 17 visit timing.',
    createdAt: '2026-12-14T15:10:00.000Z',
    read: false,
    category: 'enquiry',
  },
  {
    id: 'notif-2',
    userId: 'usr-own-1',
    title: 'New Visit Slot Request · 2 BHK Apartment · Namchi',
    body: 'Asquid Operations proposed Dec 17 (11:30 AM – 12:15 PM) for an escorted viewing.',
    createdAt: '2026-12-14T15:12:00.000Z',
    read: false,
    category: 'visit',
  },
  {
    id: 'notif-3',
    userId: 'usr-ver-1',
    title: 'Pending Property Verification · Namchi 2 BHK',
    body: 'Submitted by Tenzing Dorjee. Ownership docs and address check awaiting review.',
    createdAt: '2026-12-13T11:25:00.000Z',
    read: false,
    category: 'verification',
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-401',
    userId: 'usr-cust-1',
    userName: 'Rohan Sharma',
    userRole: 'customer',
    subject: 'North Sikkim permit question for Lachung stay',
    message: 'Do I need to submit passport photos 48 hours before check-in for Lachung stays?',
    status: 'in_review',
    createdAt: '2026-12-13T18:10:00.000Z',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-14T09:05:00.000Z',
    actorId: 'usr-ops-1',
    actorName: 'Nima Sherpa',
    actorRole: 'ops_manager',
    action: 'ASSIGN_LEAD',
    targetId: 'ASQ-2026-00124',
    details: 'Assigned enquiry ASQ-2026-00124 to Kiran Rai (Sales Agent).',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-11T17:30:00.000Z',
    actorId: 'usr-sales-1',
    actorName: 'Kiran Rai',
    actorRole: 'sales_agent',
    action: 'CLOSE_DEAL',
    targetId: 'deal-201',
    details: 'Closed Ranka 5.5 Decimal Plot token deal (₹38,00,000 · 2% commission recorded).',
  },
];
