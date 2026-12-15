import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Heart,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { ROLE_META, type UserRole } from '../../types/ecosystem';
import { CustomerViews, type CustomerTabId } from './CustomerViews';
import { OwnerViews, type OwnerTabId } from './OwnerViews';
import { OperationsViews } from './OperationsViews';

interface SidebarItem {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
}

interface SidebarGroup {
  heading?: string;
  items: SidebarItem[];
}

function getSidebarForRole(role: UserRole): SidebarGroup[] {
  if (role === 'customer') {
    return [
      {
        heading: 'CUSTOMER PORTAL',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'explore', label: 'Explore Properties', icon: Search },
          { id: 'saved', label: 'Saved Properties', icon: Heart },
          { id: 'enquiries', label: 'My Enquiries', icon: MessageSquare },
          { id: 'appointments', label: 'My Appointments', icon: Calendar },
          { id: 'recent', label: 'Recently Viewed', icon: Clock },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'profile', label: 'My Profile', icon: User },
          { id: 'support', label: 'Help & Support', icon: HelpCircle },
        ],
      },
    ];
  }

  if (role === 'owner') {
    return [
      {
        heading: 'PROPERTY OWNER & PG',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'properties', label: 'My Properties', icon: Building2 },
          { id: 'submit', label: 'Submit New Property', icon: PlusCircle },
          { id: 'status', label: 'Listing Status', icon: ListChecks },
          { id: 'availability', label: 'Availability Management', icon: CheckCircle2 },
          { id: 'visits', label: 'Visit Requests', icon: Calendar },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'documents', label: 'Documents & Verification', icon: FileCheck2 },
          { id: 'settings', label: 'Account Settings', icon: Settings },
        ],
      },
    ];
  }

  if (role === 'verification_agent') {
    return [
      {
        heading: 'VERIFICATION DESK',
        items: [
          { id: 'pending_kyc', label: 'Pending Owner KYC', icon: User },
          { id: 'pending_approvals', label: 'Pending Property Verification', icon: ClipboardCheck },
          { id: 'property_verification', label: 'Documents Awaiting Review', icon: FileCheck2 },
          { id: 'address_checks', label: 'Address Verification', icon: MapPin },
          { id: 'ownership_checks', label: 'Ownership / Authorization Checks', icon: ShieldCheck },
          { id: 'verification_history', label: 'Verification History', icon: Clock },
          { id: 'rejection_reasons', label: 'Rejection Reasons', icon: HelpCircle },
        ],
      },
    ];
  }

  if (role === 'sales_agent') {
    return [
      {
        heading: 'SALES CRM WORKSPACE',
        items: [
          { id: 'my_leads', label: 'My Leads', icon: Briefcase },
          { id: 'new_enquiries', label: 'New Enquiries', icon: MessageSquare },
          { id: 'follow_ups_due', label: 'Follow-ups Due', icon: Clock },
          { id: 'interested_customers', label: 'Interested Customers', icon: Users },
          { id: 'matched_properties', label: 'Matched Properties', icon: Building2 },
          { id: 'appointments', label: 'Appointments', icon: Calendar },
          { id: 'negotiations', label: 'Negotiations', icon: TrendingUp },
          { id: 'closed_deals', label: 'Closed Deals', icon: CheckCircle2 },
          { id: 'lost_leads', label: 'Lost Leads', icon: ListChecks },
        ],
      },
    ];
  }

  if (role === 'ops_manager') {
    return [
      {
        heading: 'OVERVIEW',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'activity_log', label: 'Activity Log', icon: Clock },
        ],
      },
      {
        heading: 'PROPERTY MANAGEMENT',
        items: [
          { id: 'all_properties', label: 'All Properties', icon: Building2 },
          { id: 'pending_approvals', label: 'Pending Approvals', icon: ListChecks },
          { id: 'property_verification', label: 'Property Verification', icon: ClipboardCheck },
        ],
      },
      {
        heading: 'OPERATIONS',
        items: [
          { id: 'leads_enquiries', label: 'Leads & Enquiries', icon: MessageSquare },
          { id: 'lead_assignment', label: 'Lead Assignment', icon: Briefcase },
          { id: 'appointments', label: 'Appointments', icon: Calendar },
          { id: 'follow_ups', label: 'Follow-ups', icon: Clock },
          { id: 'deals_closures', label: 'Deals & Closures', icon: CheckCircle2 },
        ],
      },
    ];
  }

  // Admin / Founder (full ASQUID ADMIN sidebar from Screenshot 2)
  return [
    {
      heading: 'OVERVIEW',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'analytics', label: 'Analytics', icon: TrendingUp },
        { id: 'activity_log', label: 'Activity Log', icon: Clock },
      ],
    },
    {
      heading: 'PROPERTY MANAGEMENT',
      items: [
        { id: 'all_properties', label: 'All Properties', icon: Building2 },
        { id: 'pending_approvals', label: 'Pending Approvals', icon: ListChecks },
        { id: 'property_verification', label: 'Property Verification', icon: ClipboardCheck },
        { id: 'rental_properties', label: 'Rental Properties', icon: Building2 },
        { id: 'pg_coliving', label: 'PG & Co-living', icon: Users },
        { id: 'properties_sale', label: 'Properties for Sale', icon: MapPin },
      ],
    },
    {
      heading: 'CUSTOMER MANAGEMENT',
      items: [
        { id: 'customers', label: 'Customers', icon: Users },
        { id: 'property_owners', label: 'Property Owners', icon: User },
        { id: 'verification_documents', label: 'Verification Documents', icon: FileCheck2 },
      ],
    },
    {
      heading: 'OPERATIONS',
      items: [
        { id: 'leads_enquiries', label: 'Leads & Enquiries', icon: MessageSquare },
        { id: 'lead_assignment', label: 'Lead Assignment', icon: Briefcase },
        { id: 'appointments', label: 'Appointments', icon: Calendar },
        { id: 'follow_ups', label: 'Follow-ups', icon: Clock },
        { id: 'deals_closures', label: 'Deals & Closures', icon: CheckCircle2 },
      ],
    },
    {
      heading: 'BUSINESS',
      items: [
        { id: 'revenue', label: 'Revenue', icon: TrendingUp },
        { id: 'commissions', label: 'Commissions', icon: Briefcase },
        { id: 'reports', label: 'Reports', icon: ListChecks },
        { id: 'support_tickets', label: 'Support Tickets', icon: HelpCircle },
      ],
    },
    {
      heading: 'CONFIGURATION',
      items: [
        { id: 'staff_permissions', label: 'Staff & Permissions', icon: Shield },
        { id: 'locations', label: 'Locations', icon: MapPin },
        { id: 'categories', label: 'Categories', icon: ListChecks },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];
}

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { actor, availableUsers, switchDemoUser, workspaceLoading, unreadNotifications } =
    useEcosystem();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarGroups = useMemo(() => getSidebarForRole(actor.role), [actor.role]);
  const allTabIds = useMemo(
    () => sidebarGroups.flatMap((g) => g.items.map((i) => i.id)),
    [sidebarGroups]
  );

  const defaultTab = allTabIds[0] || 'overview';
  const requestedTab = searchParams.get('tab') || defaultTab;
  const activeTab = allTabIds.includes(requestedTab) ? requestedTab : defaultTab;

  useEffect(() => {
    if (requestedTab !== activeTab) {
      setSearchParams({ tab: activeTab }, { replace: true });
    }
  }, [activeTab, requestedTab, setSearchParams]);

  const selectTab = (tabId: string) => {
    setSearchParams({ tab: tabId });
    setMobileNavOpen(false);
  };

  const roleMeta = ROLE_META[actor.role];

  const SidebarBody = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3.5 border-b border-[#E4E6E1] space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1155CC] font-semibold">
            {actor.role === 'admin' ? 'ASQUID ADMIN' : 'ASQUID WORKSPACE'}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#0088FF]/10 text-[#1155CC] font-mono text-[10px] font-semibold">
            Prototype
          </span>
        </div>
        <div className="text-sm font-semibold text-[#0B1A30] truncate">{actor.name}</div>
        <div className="text-[11px] text-[#5A687A] truncate">{roleMeta.responsibility}</div>
      </div>

      <nav
        aria-label="Workspace Sections"
        className="flex-1 overflow-y-auto panel-scrollbar px-3 py-4 space-y-5"
      >
        {sidebarGroups.map((group, idx) => (
          <div key={group.heading || idx} className="space-y-1">
            {group.heading && (
              <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A687A]">
                {group.heading}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B1A30] text-white'
                      : 'text-[#334155] hover:bg-[#F3F2EC] hover:text-[#0B1A30]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadNotifications > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#0088FF] text-white font-mono text-[10px]">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#0B1A30] pb-20 md:pb-8">
      {/* SaaS Top Bar: Breadcrumb on left + Prototype Role Switcher on right */}
      <div className="bg-white border-b border-[#E4E6E1] sticky top-16 md:top-[72px] z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open workspace sidebar"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E4E6E1] text-[#0B1A30] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
              <Link
                to="/"
                className="inline-flex items-center gap-1 font-medium text-[#5A687A] hover:text-[#1155CC] whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Marketplace</span>
              </Link>
              <span className="text-[#E4E6E1]">/</span>
              <span className="font-semibold text-[#0B1A30] truncate">{roleMeta.label}</span>
              <span className="text-[#E4E6E1] hidden sm:inline">/</span>
              <span className="text-[#5A687A] capitalize truncate hidden sm:inline">
                {activeTab.replace(/_/g, ' ')}
              </span>
            </nav>
          </div>

          {/* Prototype Demo Role Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="role-switcher"
              className="hidden md:inline font-mono text-[10px] uppercase tracking-wider text-[#5A687A]"
            >
              Switch Role:
            </label>
            <select
              id="role-switcher"
              value={actor.id}
              onChange={(e) => switchDemoUser(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg focus:outline-none focus:border-[#0088FF] cursor-pointer"
            >
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {ROLE_META[u.role].shortTag} — {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: 256px Left Sidebar + Content */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-[#E4E6E1] rounded-xl sticky top-[148px] max-h-[calc(100vh-170px)] overflow-hidden">
          {SidebarBody}
        </aside>

        <main className="flex-1 min-w-0">
          {workspaceLoading ? (
            <div className="space-y-4">
              <div className="h-20 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-[#E4E6E1] rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
            </div>
          ) : actor.role === 'customer' ? (
            <CustomerViews
              activeTab={activeTab as CustomerTabId}
              onSelectTab={(t) => selectTab(t)}
            />
          ) : actor.role === 'owner' ? (
            <OwnerViews
              activeTab={activeTab as OwnerTabId}
              onSelectTab={(t) => selectTab(t)}
            />
          ) : (
            <OperationsViews activeTab={activeTab} />
          )}
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#06101E]/45 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-[#E4E6E1] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6E1]">
              <span className="font-display text-sm font-semibold text-[#0B1A30]">
                Workspace Navigation
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-[#5A687A] hover:text-[#0B1A30]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{SidebarBody}</div>
          </div>
        </div>
      )}
    </div>
  );
}
