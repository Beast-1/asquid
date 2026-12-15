import { Link } from 'react-router-dom';
import { AzureSquidLogo } from './AzureSquidLogo';
import { useMarketplace } from '../context/MarketplaceContext';

export function Footer() {
  const { openListSpace } = useMarketplace();

  return (
    <footer className="relative overflow-hidden bg-[#0B1A30] text-[#FAFAF7] border-t border-[rgba(250,250,247,0.12)] pb-24 md:pb-8">
      {/* Subtle architectural blueprint baseline grid along the bottom foundation */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(to right, #122644 1px, transparent 1px), linear-gradient(to top, #122644 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[rgba(250,250,247,0.12)]">
          <div className="lg:col-span-4 space-y-3.5">
            <AzureSquidLogo onDark />
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] bg-gradient-to-r from-[#00D4FF] to-[#0088FF] bg-clip-text text-transparent">
              Stays, Monthly PGs &amp; Mountain Land
            </p>
            <p className="text-xs text-[#94A3B8] max-w-sm leading-relaxed">
              Verified mountain homestays, remote workations, zero-brokerage PGs, and inspected land &amp; heritage homes across Sikkim and the Darjeeling Himalayas.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 text-xs">
            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]">
                Rent &amp; Stay
              </div>
              <ul className="space-y-2 text-[#94A3B8]">
                <li>
                  <Link
                    to="/explore?category=homestay"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Homestays &amp; Lodges
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=workation"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Workation Suites
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=cottage"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Cottages &amp; Cabins
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?cadence=night"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    All Nightly Stays
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]">
                PGs &amp; Monthly
              </div>
              <ul className="space-y-2 text-[#94A3B8]">
                <li>
                  <Link
                    to="/explore?category=pg"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Student &amp; Pro PGs
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=residential"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Long-Term Flats
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=commercial"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Retail &amp; Cafes
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?cadence=month"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    All Monthly Rentals
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]">
                Buy (Plots &amp; Homes)
              </div>
              <ul className="space-y-2 text-[#94A3B8]">
                <li>
                  <Link
                    to="/explore?cadence=sale"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    All Land &amp; Homes
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=plot"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Surveyed Plots
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?category=plot&q=Heritage"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Heritage Restorations
                  </Link>
                </li>
                <li>
                  <Link
                    to="/demands"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Post Buyer Request
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]">
                Locations
              </div>
              <ul className="space-y-2 text-[#94A3B8]">
                <li>
                  <Link
                    to="/explore?q=Gangtok"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Gangtok
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?locality=Pelling"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Pelling
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?locality=Darjeeling"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Darjeeling
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore?locality=Kalimpong"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Kalimpong
                  </Link>
                </li>
                <li>
                  <Link
                    to="/locations"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Siliguri &amp; All Hubs
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]">
                Host / Sell
              </div>
              <ul className="space-y-2 text-[#94A3B8]">
                <li>
                  <button
                    type="button"
                    onClick={() => openListSpace('rental')}
                    className="hover:text-[#FAFAF7] transition-colors duration-150 text-left cursor-pointer"
                  >
                    List Stay, Flat or PG
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openListSpace('sale')}
                    className="hover:text-[#FAFAF7] transition-colors duration-150 text-left cursor-pointer"
                  >
                    Sell Plot or Heritage Home
                  </button>
                </li>
                <li>
                  <Link
                    to="/dashboard"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Operations Portal
                  </Link>
                </li>
                <li>
                  <Link
                    to="/saved"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Saved Shortlist
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Terms &amp; Norms
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className="hover:text-[#FAFAF7] transition-colors duration-150"
                  >
                    Privacy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <span>
            properties.azuresquid.in · Azure Squid Properties
          </span>
          <span>Sikkim &amp; Darjeeling Himalayas · Managed by Asquid Operations</span>
        </div>

        {/* Sculpted Oversized Architectural Watermark */}
        <div
          aria-hidden="true"
          className="pt-4 sm:pt-6 select-none overflow-hidden flex items-end justify-center"
        >
          <span className="font-display font-semibold uppercase tracking-[-0.03em] leading-[0.82] text-[clamp(3.1rem,13.5vw,10.5rem)] text-[#122644] whitespace-nowrap">
            AZURE SQUID
          </span>
        </div>
      </div>
    </footer>
  );
}
