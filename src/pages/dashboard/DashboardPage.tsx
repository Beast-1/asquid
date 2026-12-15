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
  Columns2,
  FileCheck2,
  Heart,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  Shield,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { SeoHead } from '../../components/SeoHead';
import { ROLE_META, type UserRole } from '../../types/ecosystem';
import { CustomerViews, type CustomerTabId } from './CustomerViews';
import { OwnerViews, type OwnerTabId } from './OwnerViews';
import { OperationsViews } from './OperationsViews';

interface SidebarItem {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

interface SidebarGroup {
  heading?: string;
  items: SidebarItem[];
}

function normalizeOpsTab(requested: string): string {
  const map: Record<string, string> = {
    dashboard: 'dashboard',
    analytics: 'dashboard',
    task_split: 'task_split',
    leads_enquiries: 'leads_enquiries',
    lead_assignment: 'leads_enquiries',
    follow_ups: 'leads_enquiries',
    appointments: 'appointments',
    deals_closures: 'leads_enquiries',
    property_verification: 'property_verification',
    pending_approvals: 'pending_approvals',
    verification_documents: 'property_verification',
    all_properties: 'all_properties',
    rental_properties: 'all_properties',
    pg_coliving: 'all_properties',
    properties_sale: 'all_properties',
    revenue: 'revenue',
    commissions: 'revenue',
    support_tickets: 'support_tickets',
    reports: 'support_tickets',
    customers: 'support_tickets',
    property_owners: 'support_tickets',
    staff_permissions: 'staff_permissions',
    activity_log: 'staff_permissions',
    locations: 'staff_permissions',
    categories: 'staff_permissions',
    settings: 'staff_permissions',
  };
  return map[requested] || 'dashboard';
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function getSidebarForRole(
  role: UserRole,
  counts: {
    pendingVerifyCount: number;
    openLeadsCount: number;
    openTicketsCount: number;
  }
): SidebarGroup[] {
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

  // Streamlined 2-Person Founding & Operations Workspace
  return [
    {
      heading: 'COMMAND DESK',
      items: [
        { id: 'dashboard', label: 'Command Overview', icon: LayoutDashboard },
        { id: 'task_split', label: '2-Person Task Split', icon: Columns2 },
      ],
    },
    {
      heading: 'DAILY OPERATIONS',
      items: [
        {
          id: 'leads_enquiries',
          label: 'CRM & Site Visits',
          icon: Briefcase,
          badgeCount: counts.openLeadsCount || undefined,
        },
        {
          id: 'property_verification',
          label: 'Inventory & Verification',
          icon: ClipboardCheck,
          badgeCount: counts.pendingVerifyCount || undefined,
        },
      ],
    },
    {
      heading: 'REVENUE & GOVERNANCE',
      items: [
        { id: 'revenue', label: 'Deals & Settlements', icon: TrendingUp },
        {
          id: 'support_tickets',
          label: 'Support & Directory',
          icon: HelpCircle,
          badgeCount: counts.openTicketsCount || undefined,
        },
        { id: 'staff_permissions', label: 'Audit & Division Rules', icon: Shield },
      ],
    },
  ];
}

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    actor,
    availableUsers,
    switchDemoUser,
    workspace,
    workspaceLoading,
    unreadNotifications,
  } = useEcosystem();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isOpsUser = actor.role !== 'customer' && actor.role !== 'owner';

  const sidebarCounts = useMemo(() => {
    const ops = workspace?.opsData;
    const pendingVerifyCount = (ops?.properties ?? []).filter(
      (p) =>
        p.approvalStatus === 'pending_verification' ||
        p.approvalStatus === 'pending_admin_approval' ||
        p.approvalStatus === 'changes_requested' ||
        Boolean(p.pendingStatusRequest)
    ).length;
    const openLeadsCount = (ops?.leads ?? []).filter(
      (l) => l.stage !== 'closed_won' && l.stage !== 'closed_lost'
    ).length;
    const openTicketsCount = (workspace?.supportTickets ?? []).filter(
      (t) => t.status !== 'resolved'
    ).length;
    return { pendingVerifyCount, openLeadsCount, openTicketsCount };
  }, [workspace]);

  const sidebarGroups = useMemo(
    () => getSidebarForRole(actor.role, sidebarCounts),
    [actor.role, sidebarCounts]
  );

  const allTabIds = useMemo(
    () => sidebarGroups.flatMap((g) => g.items.map((i) => i.id)),
    [sidebarGroups]
  );

  const rawRequestedTab = searchParams.get('tab') || (isOpsUser ? 'dashboard' : 'overview');
  const resolvedTab = isOpsUser ? normalizeOpsTab(rawRequestedTab) : rawRequestedTab;
  const activeTab = allTabIds.includes(resolvedTab) ? resolvedTab : allTabIds[0] || 'dashboard';

  // Keep original semantic sub-tab view if caller linked directly to appointments / pending_approvals / all_properties / activity_log / etc.
  const effectiveOpsTab = isOpsUser ? rawRequestedTab : activeTab;

  useEffect(() => {
    if (!isOpsUser && rawRequestedTab !== activeTab) {
      setSearchParams({ tab: activeTab }, { replace: true });
    }
  }, [activeTab, isOpsUser, rawRequestedTab, setSearchParams]);

  const selectTab = (tabId: string) => {
    setSearchParams({ tab: tabId });
    setMobileNavOpen(false);
  };

  const roleMeta = ROLE_META[actor.role];
  const opsTeam = availableUsers.filter((u) => u.role === 'admin' || u.role === 'ops_manager');
  const partnerPeer = opsTeam.find((u) => u.id !== actor.id);

  const SidebarBody = (
    <div className="flex flex-col h-full">
      {/* Operator Identity Card */}
      <div className="px-4 py-4 border-b border-[#E4E6E1] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1155CC] font-semibold">
            {isOpsUser ? 'ASQUID DESK' : 'PORTAL'}
          </span>
          {isOpsUser && (
            <span className="font-mono text-[10px] text-[#5A687A] tabular-nums">2-Person Team</span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0B1A30] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(actor.name)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#0B1A30] truncate">{actor.name}</div>
            <div className="text-[11px] text-[#5A687A] truncate">{actor.title}</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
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
                  {item.id === 'notifications' && unreadNotifications > 0 ? (
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#00D4FF]' : 'text-[#1155CC]'
                      }`}
                    >
                      {unreadNotifications}
                    </span>
                  ) : typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#00D4FF]' : 'text-[#5A687A]'
                      }`}
                    >
                      {item.badgeCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Partner Quick Switch Footer (Operations Only) */}
      {isOpsUser && partnerPeer && (
        <div className="p-3 border-t border-[#E4E6E1] bg-[#FAFAF7]">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5A687A]">
            Co-Lead on Duty
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#0B1A30] truncate">
                {partnerPeer.name}
              </div>
              <div className="text-[11px] text-[#5A687A] truncate">
                {partnerPeer.role === 'admin' ? 'Supply & Verification' : 'Client CRM & Visits'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => switchDemoUser(partnerPeer.id)}
              className="px-2.5 py-1 text-[11px] font-medium text-[#1155CC] border border-[#E4E6E1] bg-white hover:border-[#1155CC] rounded-md whitespace-nowrap cursor-pointer"
            >
              Switch
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#0B1A30] pb-20 md:pb-8">
      <SeoHead
        title={`${roleMeta.label} | Azure Squid Properties`}
        description="Role-scoped Azure Squid two-person operations, verification, owner inventory, and enquiry workspace."
        canonicalPath="/dashboard"
        noindex
      />

      {/* Architectural Top Bar */}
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
              <span className="font-semibold text-[#0B1A30] truncate">
                {isOpsUser ? actor.name : roleMeta.label}
              </span>
              <span className="text-[#E4E6E1] hidden sm:inline">/</span>
              <span className="text-[#5A687A] capitalize truncate hidden sm:inline">
                {activeTab.replace(/_/g, ' ')}
              </span>
            </nav>
          </div>

          {/* Right controls: 2-Person Quick Toggle on desktop + Account Switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isOpsUser && opsTeam.length === 2 && (
              <div
                className="hidden md:inline-flex items-center bg-[#FAFAF7] border border-[#E4E6E1] rounded-lg p-0.5"
                role="group"
                aria-label="Switch between the two operations leads"
              >
                {opsTeam.map((op) => {
                  const selected = op.id === actor.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => switchDemoUser(op.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#0B1A30] text-white'
                          : 'text-[#5A687A] hover:text-[#0B1A30]'
                      }`}
                    >
                      {op.name.split(' ')[0]} ·{' '}
                      {op.role === 'admin' ? 'Supply' : 'CRM'}
                    </button>
                  );
                })}
              </div>
            )}

            <select
              id="role-switcher"
              aria-label="Switch active workspace account"
              value={actor.id}
              onChange={(e) => switchDemoUser(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-[#0B1A30] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#0088FF] rounded-lg focus:outline-none focus:border-[#0088FF] cursor-pointer whitespace-nowrap"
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

      {/* Main Split Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-[#E4E6E1] rounded-lg sticky top-[148px] max-h-[calc(100vh-170px)] overflow-hidden">
          {SidebarBody}
        </aside>

        <main className="flex-1 min-w-0">
          {workspaceLoading ? (
            <div className="space-y-4">
              <div className="h-20 bg-white border border-[#E4E6E1] rounded-lg animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-[#E4E6E1] rounded-lg animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-[#E4E6E1] rounded-lg animate-pulse" />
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
            <OperationsViews
              activeTab={effectiveOpsTab}
              onSelectTab={(t) => selectTab(t)}
            />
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
