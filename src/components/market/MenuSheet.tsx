import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LayoutDashboard, MessageCircle, Sparkles } from 'lucide-react';
import { AzureSquidWordmark } from '../AzureSquidLogo';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useEcosystem } from '../../context/EcosystemContext';
import { ROLE_META, type UserRole } from '../../types/ecosystem';
import {
  AZURE_SQUID_CONCIERGE_WHATSAPP,
  isMonthlyListing,
  isSaleListing,
  isStayListing,
  whatsappDeepLink,
} from '../../lib/api';

function formatCount(count: number): string {
  return String(count).padStart(2, '0');
}

const QUICK_LOCATIONS = [
  { label: 'Gangtok', to: '/explore?q=Gangtok' },
  { label: 'Pelling', to: '/explore?locality=Pelling' },
  { label: 'Darjeeling', to: '/explore?locality=Darjeeling' },
  { label: 'Siliguri', to: '/explore?cluster=foothills-transit' },
  { label: 'All Regions', to: '/locations' },
];

const QUICK_ROLES: Array<{ role: UserRole; label: string }> = [
  { role: 'customer', label: 'Customer' },
  { role: 'owner', label: 'Owner' },
  { role: 'admin', label: 'Admin' },
  { role: 'ops_manager', label: 'Ops Mgr' },
  { role: 'verification_agent', label: 'Verifier' },
  { role: 'sales_agent', label: 'Sales CRM' },
];

export function MenuSheet() {
  const navigate = useNavigate();
  const { menuOpen, setMenuOpen, openListSpace, properties } = useMarketplace();
  const { actor, switchDemoRole } = useEcosystem();
  const close = () => setMenuOpen(false);

  const staysCount = properties.filter(isStayListing).length;
  const monthlyCount = properties.filter(isMonthlyListing).length;
  const saleCount = properties.filter(isSaleListing).length;
  const totalCount = properties.length;

  const categories = [
    {
      label: 'Stays & Workations',
      subtitle: 'Boutique cottages, homestays, fiber-ready floors',
      count: formatCount(staysCount),
      to: '/explore?vertical=stays',
    },
    {
      label: 'PGs & Monthly Rentals',
      subtitle: 'Verified rooms & long-term flats',
      count: formatCount(monthlyCount),
      to: '/explore?vertical=monthly',
    },
    {
      label: 'Plots & Heritage Homes',
      subtitle: 'Land & older homes for sale',
      count: formatCount(saleCount),
      to: '/explore?vertical=sale',
    },
    {
      label: 'Full Property Index',
      subtitle: 'All verified listings in one filterable view',
      count: formatCount(totalCount),
      to: '/explore',
    },
  ];

  const conciergeHref = whatsappDeepLink(
    AZURE_SQUID_CONCIERGE_WHATSAPP,
    'Hello Azure Squid Operations, I would like assistance finding or scheduling a visit for a property in Sikkim or Darjeeling.'
  );

  return (
    <Sheet
      open={menuOpen}
      onClose={close}
      title="Azure Squid"
      titleContent={<AzureSquidWordmark />}
      edge="right"
      translucent
      footer={
        <div className="flex items-center gap-2.5">
          <Link
            to="/dashboard"
            onClick={close}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1A30] hover:bg-[#1155CC] text-[#FAFAF7] text-xs font-semibold transition-colors shadow-[0_10px_24px_-12px_rgba(11,26,48,0.45)]"
          >
            <LayoutDashboard className="w-4 h-4 text-[#00D4FF]" />
            <span>Open Portal</span>
          </Link>
          <a
            href={conciergeHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/70 hover:bg-white border border-white/80 text-[#0B1A30] text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#1FA855]" />
            <span>Ops Desk</span>
          </a>
        </div>
      }
    >
      <nav aria-label="Menu Navigation" className="space-y-6">
        {/* 0. Active Asquid Ecosystem Portal & Quick Role Switcher */}
        <section
          aria-labelledby="menu-portal-heading"
          className="p-4 rounded-2xl bg-white/55 backdrop-blur-md border border-white/80 shadow-[0_10px_24px_-14px_rgba(11,26,48,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p
                id="menu-portal-heading"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1155CC] font-semibold flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Asquid Ecosystem Portal
              </p>
              <div className="text-sm font-semibold text-[#0B1A30] mt-0.5">
                {actor.name}{' '}
                <span className="text-xs font-normal text-[#5A687A]">
                  ({ROLE_META[actor.role].shortTag})
                </span>
              </div>
            </div>
            <Link
              to="/dashboard"
              onClick={close}
              className="px-2.5 py-1 rounded-lg bg-[#0B1A30] text-white text-[11px] font-semibold hover:bg-[#1155CC] transition-colors shrink-0"
            >
              Open &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {QUICK_ROLES.map((r) => {
              const active = actor.role === r.role;
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={async () => {
                    await switchDemoRole(r.role);
                    close();
                    navigate('/dashboard');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                      : 'bg-white/65 text-[#334155] border-white/80 hover:border-[#0088FF] hover:text-[#1155CC]'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 1. Explore by Category — Sleek Glassmorphic Row Cards */}
        <section aria-labelledby="menu-categories-heading" className="space-y-2.5">
          <p
            id="menu-categories-heading"
            className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5A687A]"
          >
            Explore by Category
          </p>
          <ul className="space-y-2">
            {categories.map((cat) => (
              <li key={cat.label}>
                <Link
                  to={cat.to}
                  onClick={close}
                  className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-white/45 hover:bg-white/80 backdrop-blur-md border border-white/75 hover:border-[#0088FF]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
                >
                  <div className="min-w-0">
                    <span className="block font-display text-[15px] font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug">
                      {cat.label}
                    </span>
                    <span className="block text-[11.5px] text-[#5A687A] mt-0.5 leading-snug truncate">
                      {cat.subtitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-[#5A687A] group-hover:text-[#1155CC]">
                      {cat.count}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#5A687A] group-hover:text-[#1155CC] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Quick Locations */}
        <section aria-labelledby="menu-locations-heading" className="space-y-2.5">
          <p
            id="menu-locations-heading"
            className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5A687A]"
          >
            Quick Locations
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_LOCATIONS.map((loc) => (
              <Link
                key={loc.label}
                to={loc.to}
                onClick={close}
                className="min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-white/50 backdrop-blur-md border border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:border-[#0088FF]/55 hover:bg-white/85 text-xs font-medium text-[#0B1A30] hover:text-[#1155CC] transition-all"
              >
                {loc.label}
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Studio, Operations & Trust */}
        <section aria-labelledby="menu-studio-heading" className="space-y-2.5 pt-1">
          <p
            id="menu-studio-heading"
            className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5A687A]"
          >
            Operations &amp; Trust
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link
              to="/demands"
              onClick={close}
              className="px-3 py-2.5 rounded-xl bg-white/40 hover:bg-white/75 border border-white/65 font-medium text-[#334155] hover:text-[#0B1A30] transition-colors"
            >
              Demand Board
            </Link>
            <button
              type="button"
              onClick={() => {
                close();
                openListSpace('rental');
              }}
              className="px-3 py-2.5 rounded-xl bg-white/40 hover:bg-white/75 border border-white/65 font-medium text-left text-[#334155] hover:text-[#0B1A30] transition-colors cursor-pointer"
            >
              List or Sell Space
            </button>
            <Link
              to="/terms"
              onClick={close}
              className="px-3 py-2.5 rounded-xl bg-white/40 hover:bg-white/75 border border-white/65 font-medium text-[#334155] hover:text-[#0B1A30] transition-colors"
            >
              Terms &amp; Verification
            </Link>
            <Link
              to="/privacy"
              onClick={close}
              className="px-3 py-2.5 rounded-xl bg-white/40 hover:bg-white/75 border border-white/65 font-medium text-[#334155] hover:text-[#0B1A30] transition-colors"
            >
              Privacy Policy
            </Link>
          </div>
        </section>
      </nav>
    </Sheet>
  );
}
