import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { AzureSquidWordmark } from '../AzureSquidLogo';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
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

export function MenuSheet() {
  const { menuOpen, setMenuOpen, openListSpace, properties } = useMarketplace();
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
    'Hello Azure Squid Concierge, I would like assistance finding or scheduling a visit for a property in Sikkim or Darjeeling.'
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
        <a
          href={conciergeHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={close}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1A30]/92 hover:bg-[#1155CC] text-[#FAFAF7] text-sm font-medium transition-colors shadow-[0_10px_24px_-12px_rgba(11,26,48,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
        >
          <MessageCircle className="w-4 h-4 text-[#00D4FF]" />
          <span>WhatsApp Concierge</span>
        </a>
      }
    >
      <nav aria-label="Menu Navigation" className="divide-y divide-[#0B1A30]/10">
        {/* 1. Explore by Category — Large Syne / Display Links with tabular-nums index counts */}
        <section aria-labelledby="menu-categories-heading" className="pb-6">
          <p
            id="menu-categories-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A] mb-3.5"
          >
            Explore by Category
          </p>
          <ul className="space-y-4">
            {categories.map((cat) => (
              <li key={cat.label}>
                <Link
                  to={cat.to}
                  onClick={close}
                  className="group flex items-baseline justify-between gap-4 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] rounded-md"
                >
                  <div className="min-w-0">
                    <span className="block font-display text-lg font-semibold text-[#0B1A30] group-hover:text-[#1155CC] transition-colors leading-snug">
                      {cat.label}
                    </span>
                    <span className="block text-xs text-[#5A687A] mt-0.5 leading-relaxed">
                      {cat.subtitle}
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#5A687A] group-hover:text-[#1155CC] shrink-0 transition-colors">
                    {cat.count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Quick Locations — Compact Glassmorphic Chips */}
        <section aria-labelledby="menu-locations-heading" className="py-6">
          <p
            id="menu-locations-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A] mb-3.5"
          >
            Quick Locations
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_LOCATIONS.map((loc) => (
              <Link
                key={loc.label}
                to={loc.to}
                onClick={close}
                className="min-h-[38px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-white/45 backdrop-blur-md border border-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_4px_12px_-6px_rgba(11,26,48,0.14)] hover:border-[#0088FF]/55 hover:bg-white/75 text-xs font-medium text-[#0B1A30] hover:text-[#1155CC] transition-all"
              >
                {loc.label}
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Studio & Trust — Subtle Secondary Links in Muted Slate #5A687A */}
        <section aria-labelledby="menu-studio-heading" className="pt-6 pb-2">
          <p
            id="menu-studio-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A] mb-3"
          >
            Studio &amp; Trust
          </p>
          <ul className="space-y-1 text-sm text-[#5A687A]">
            <li>
              <Link
                to="/terms"
                onClick={close}
                className="block py-2 hover:text-[#0B1A30] transition-colors"
              >
                Azure Squid Verification
              </Link>
            </li>
            <li>
              <Link
                to="/demands"
                onClick={close}
                className="block py-2 hover:text-[#0B1A30] transition-colors"
              >
                Demand Board
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  close();
                  openListSpace('rental');
                }}
                className="w-full text-left py-2 hover:text-[#0B1A30] transition-colors cursor-pointer"
              >
                List or Sell With Us
              </button>
            </li>
            <li>
              <a
                href={conciergeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
                className="block py-2 hover:text-[#0B1A30] transition-colors"
              >
                Contact / Concierge
              </a>
            </li>
            <li>
              <Link
                to="/privacy"
                onClick={close}
                className="block py-2 text-xs text-[#5A687A]/85 hover:text-[#0B1A30] transition-colors"
              >
                Privacy &amp; Terms
              </Link>
            </li>
          </ul>
        </section>
      </nav>
    </Sheet>
  );
}
