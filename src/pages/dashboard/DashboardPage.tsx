import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Columns2,
  FileCheck2,
  Heart,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  LogOut,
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
    analytics: 'analytics',
    task_split: 'task_split',
    leads_enquiries: 'leads_enquiries',
    lead_assignment: 'leads_enquiries',
    follow_ups: 'leads_enquiries',
    deals_closures: 'leads_enquiries',
    appointments: 'appointments',
    property_verification: 'property_verification',
    pending_approvals: 'property_verification',
    verification_documents: 'property_verification',
    pending_kyc: 'property_verification',
    verification_history: 'property_verification',
    rejection_reasons: 'property_verification',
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
    upcomingVisitsCount: number;
    openTicketsCount: number;
  }
): SidebarGroup[] {
  if (role === 'customer') {
    return [
      {
        heading: 'Discover & Shortlist',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'explore', label: 'Explore Properties', icon: Search },
          { id: 'saved', label: 'Saved Properties', icon: Heart },
          { id: 'recent', label: 'Recently Viewed', icon: Clock },
        ],
      },
      {
        heading: 'Enquiries & Visits',
        items: [
          { id: 'enquiries', label: 'My Enquiries', icon: MessageSquare },
          { id: 'appointments', label: 'Upcoming Visits', icon: Calendar },
          { id: 'notifications', label: 'Notifications', icon: Bell },
        ],
      },
      {
        heading: 'Account',
        items: [
          { id: 'profile', label: 'My Profile', icon: User },
          { id: 'support', label: 'Help & Support', icon: HelpCircle },
        ],
      },
    ];
  }

  if (role === 'owner') {
    return [
      {
        heading: 'Portfolio',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'properties', label: 'My Properties', icon: Building2 },
          { id: 'submit', label: 'Submit New Property', icon: PlusCircle },
          { id: 'status', label: 'Verification Status', icon: ListChecks },
        ],
      },
      {
        heading: 'Operations',
        items: [
          { id: 'availability', label: 'Availability & Beds', icon: CheckCircle2 },
          { id: 'visits', label: 'Visit Requests', icon: Calendar },
          { id: 'documents', label: 'Documents & KYC', icon: FileCheck2 },
        ],
      },
      {
        heading: 'Account',
        items: [
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'settings', label: 'Account Settings', icon: Settings },
        ],
      },
    ];
  }

  return [
    {
      heading: 'Command Desk',
      items: [
        { id: 'dashboard', label: 'Command Overview', icon: LayoutDashboard },
        { id: 'analytics', label: 'Analytics & Funnel', icon: BarChart3 },
        { id: 'task_split', label: '2-Person Task Split', icon: Columns2 },
      ],
    },
    {
      heading: 'CRM & Site Visits',
      items: [
        {
          id: 'leads_enquiries',
          label: 'CRM Pipeline',
          icon: Briefcase,
          badgeCount: counts.openLeadsCount || undefined,
        },
        {
          id: 'appointments',
          label: 'Site Visits',
          icon: CalendarClock,
          badgeCount: counts.upcomingVisitsCount || undefined,
        },
      ],
    },
    {
      heading: 'Supply & Verification',
      items: [
        {
          id: 'property_verification',
          label: 'Verification Queue',
          icon: ClipboardCheck,
          badgeCount: counts.pendingVerifyCount || undefined,
        },
        {
          id: 'all_properties',
          label: 'Property Inventory',
          icon: Building2,
        },
      ],
    },
    {
      heading: 'Finance & Governance',
      items: [
        { id: 'revenue', label: 'Deals & Settlements', icon: TrendingUp },
        {
          id: 'support_tickets',
          label: 'Directory & Support',
          icon: HelpCircle,
          badgeCount: counts.openTicketsCount || undefined,
        },
        { id: 'staff_permissions', label: 'Audit & Governance', icon: Shield },
      ],
    },
  ];
}

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    actor,
    authLoading,
    signOut,
    workspace,
    workspaceLoading,
    unreadNotifications,
  } = useEcosystem();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const actorRole: UserRole = actor?.role ?? 'customer';
  const isOpsUser = actorRole !== 'customer' && actorRole !== 'owner';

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
    const upcomingVisitsCount = (ops?.appointments ?? []).filter(
      (a) => a.status === 'pending_owner' || a.status === 'confirmed' || a.status === 'rescheduled'
    ).length;
    const openTicketsCount = (workspace?.supportTickets ?? []).filter(
      (t) => t.status !== 'resolved'
    ).length;
    return { pendingVerifyCount, openLeadsCount, upcomingVisitsCount, openTicketsCount };
  }, [workspace]);

  const sidebarGroups = useMemo(
    () => getSidebarForRole(actorRole, sidebarCounts),
    [actorRole, sidebarCounts]
  );

  const allTabIds = useMemo(
    () => sidebarGroups.flatMap((g) => g.items.map((i) => i.id)),
    [sidebarGroups]
  );

  const rawRequestedTab = searchParams.get('tab') || (isOpsUser ? 'dashboard' : 'overview');
  const resolvedTab = isOpsUser ? normalizeOpsTab(rawRequestedTab) : rawRequestedTab;
  const activeTab = allTabIds.includes(resolvedTab) ? resolvedTab : allTabIds[0] || 'dashboard';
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAF7] max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-5">
        <div className="h-14 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="h-96 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
          <div className="lg:col-span-3 h-96 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!actor) {
    return <Navigate to="/login" state={{ from: '/dashboard' }} replace />;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const roleMeta = ROLE_META[actor.role];

  const activeNavLabel =
    sidebarGroups.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label ||
    activeTab.replace(/_/g, ' ');

  const SidebarBody = (
    <div className="flex flex-col h-full">
      {/* User / Workspace Identity */}
      <div className="px-4 py-4 border-b border-[#E4E6E1] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#1155CC]">
            {isOpsUser ? 'Operations Console' : roleMeta.shortTag}
          </span>
          {isOpsUser && (
            <span className="text-[11px] text-[#5A687A] tabular-nums">2-Person Desk</span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#0B1A30] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(actor.name)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#0B1A30] truncate">{actor.name}</div>
            <div className="text-[11px] text-[#5A687A] truncate">{actor.title}</div>
          </div>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Workspace Sections"
        className="flex-1 overflow-y-auto panel-scrollbar px-3 py-4 space-y-5"
      >
        {sidebarGroups.map((group, idx) => (
          <div key={group.heading || idx} className="space-y-1">
            {group.heading && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-[#5A687A]">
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
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1A30] text-white shadow-xs'
                      : 'text-[#334155] hover:bg-[#F3F2EC] hover:text-[#0B1A30]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#00D4FF]' : 'text-[#5A687A]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadNotifications > 0 ? (
                    <span
                      className={`font-mono text-[11px] tabular-nums font-semibold ${
                        active ? 'text-[#00D4FF]' : 'text-[#1155CC]'
                      }`}
                    >
                      {unreadNotifications}
                    </span>
                  ) : typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
                    <span
                      className={`font-mono text-[11px] tabular-nums font-semibold ${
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

      {/* Sidebar Footer Context */}
      <div className="p-3.5 border-t border-[#E4E6E1] bg-[#FAFAF7] space-y-2.5">
        <Link
          to="/explore"
          className="flex items-center justify-between gap-2 text-xs font-medium text-[#0B1A30] hover:text-[#1155CC] transition-colors"
        >
          <span>Browse Marketplace</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#334155] hover:text-[#DC2626] bg-white border border-[#E4E6E1] hover:border-[#DC2626]/40 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#0B1A30] pb-20 md:pb-10">
      <SeoHead
        title={`${roleMeta.label} | Azure Squid Properties`}
        description="Role-scoped Azure Squid workspace for customers, property owners, and two-person operations across Sikkim and Darjeeling."
        canonicalPath="/dashboard"
        noindex
      />

      {/* Compact Sticky Workspace Top Navigation */}
      <div className="bg-white/95 backdrop-blur-md border-b border-[#E4E6E1] sticky top-16 md:top-[72px] z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open workspace sidebar"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E4E6E1] text-[#0B1A30] hover:border-[#0088FF] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 font-medium text-[#5A687A] hover:text-[#1155CC] whitespace-nowrap transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Marketplace</span>
              </Link>
              <span className="text-[#E4E6E1]">/</span>
              <span className="font-semibold text-[#0B1A30] truncate whitespace-nowrap">
                {isOpsUser ? actor.name : roleMeta.label}
              </span>
              <span className="text-[#E4E6E1] hidden sm:inline">/</span>
              <span className="text-[#5A687A] truncate hidden sm:inline whitespace-nowrap">
                {activeNavLabel}
              </span>
            </nav>
          </div>

          {/* Right Controls: Notifications + Signed-in Badge + Sign Out */}
          <div className="flex items-center gap-2 shrink-0">
            {!isOpsUser && (
              <button
                type="button"
                onClick={() => selectTab('notifications')}
                aria-label="Open notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-[#0B1A30] hover:border-[#0088FF] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1155CC]" />
                )}
              </button>
            )}

            <div className="hidden sm:inline-flex items-center gap-2 px-3 h-9 rounded-lg border border-[#E4E6E1] bg-[#FAFAF7] text-xs font-medium text-[#0B1A30] whitespace-nowrap">
              <span className="text-[#1155CC] font-semibold">{roleMeta.shortTag}</span>
              <span className="text-[#E4E6E1]">|</span>
              <span>{actor.name}</span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-semibold text-[#334155] hover:text-[#DC2626] bg-[#FAFAF7] border border-[#E4E6E1] hover:border-[#DC2626]/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-[#E4E6E1] rounded-xl sticky top-[148px] max-h-[calc(100vh-170px)] overflow-hidden">
          {SidebarBody}
        </aside>

        <main className="flex-1 min-w-0">
          {workspaceLoading ? (
            <div className="space-y-5">
              <div className="h-20 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-[#E4E6E1] rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-72 bg-white border border-[#E4E6E1] rounded-xl animate-pulse" />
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
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E4E6E1]">
              <span className="font-display text-sm font-semibold text-[#0B1A30]">
                Workspace Menu
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close workspace sidebar"
                className="p-1.5 rounded-lg text-[#5A687A] hover:text-[#0B1A30] cursor-pointer"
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
