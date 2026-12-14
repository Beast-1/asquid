import { Link } from 'react-router-dom';
import { AzureSquidLogo } from './AzureSquidLogo';
import { useMarketplace } from '../context/MarketplaceContext';

export function Footer() {
  const { setListSpaceOpen } = useMarketplace();

  return (
    <footer className="bg-[#0B1A30] text-[#FAFAF7] border-t border-[#0B1A30]/20 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#FAFAF7]/15">
          <div className="md:col-span-5 space-y-3">
            <AzureSquidLogo onDark />
            <p className="text-sm font-medium text-[#00D2FF]">
              Azure Squid Properties • Stays, Workations &amp; Mountain Spaces
            </p>
            <p className="text-xs text-[#FAFAF7]/75 max-w-md leading-relaxed">
              Community-rooted property stays, workation retreats, cottages, and local commercial spaces across East, West, South &amp; North Sikkim and the Darjeeling foothills. Connect directly via WhatsApp.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs">
            <div className="font-semibold text-[#FAFAF7]">Sikkim Regions</div>
            <ul className="space-y-1.5 text-[#FAFAF7]/75">
              <li>
                <Link to="/explore?cluster=east-sikkim" className="hover:text-[#00D2FF]">
                  East Sikkim (Gangtok, Deorali, Tadong)
                </Link>
              </li>
              <li>
                <Link to="/explore?cluster=west-sikkim" className="hover:text-[#00D2FF]">
                  West Sikkim (Pelling, Dentam, Uttarey)
                </Link>
              </li>
              <li>
                <Link to="/explore?cluster=south-sikkim" className="hover:text-[#00D2FF]">
                  South Sikkim (Namchi, Ravangla, Temi)
                </Link>
              </li>
              <li>
                <Link to="/explore?cluster=north-sikkim" className="hover:text-[#00D2FF]">
                  North Sikkim (Mangan, Lachen, Lachung)
                </Link>
              </li>
              <li>
                <Link to="/explore?cluster=foothills-transit" className="hover:text-[#00D2FF]">
                  Foothills Transit (Kalimpong, Kurseong)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-semibold text-[#FAFAF7]">Marketplace</div>
            <ul className="space-y-1.5 text-[#FAFAF7]/75">
              <li>
                <Link to="/explore" className="hover:text-[#00D2FF]">
                  Browse All Spaces
                </Link>
              </li>
              <li>
                <Link to="/demands" className="hover:text-[#00D2FF]">
                  Demand Board
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-[#00D2FF]">
                  Saved Shortlist
                </Link>
              </li>
              <li>
                <Link to="/locations" className="hover:text-[#00D2FF]">
                  Permit &amp; Transit Guide
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-semibold text-[#FAFAF7]">Hosts &amp; Trust</div>
            <ul className="space-y-1.5 text-[#FAFAF7]/75">
              <li>
                <button
                  type="button"
                  onClick={() => setListSpaceOpen(true)}
                  className="hover:text-[#00D2FF] text-left cursor-pointer"
                >
                  List Space via WhatsApp
                </button>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#00D2FF]">
                  Terms &amp; House Norms
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#00D2FF]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#FAFAF7]/60">
          <span>
            properties.azuresquid.in · Azure Squid Properties • Stays, Workations &amp; Mountain Spaces
          </span>
          <span>Sikkim &amp; Darjeeling Himalayas · Direct WhatsApp Hospitality</span>
        </div>
      </div>
    </footer>
  );
}
