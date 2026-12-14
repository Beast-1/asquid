import { Link } from 'react-router-dom';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { CATEGORY_LABELS, type PropertyCategory } from '../../types/property';

export function MenuSheet() {
  const { menuOpen, setMenuOpen, setListSpaceOpen, savedIds } = useMarketplace();
  const close = () => setMenuOpen(false);

  return (
    <Sheet open={menuOpen} onClose={close} title="Azure Squid Properties" edge="right">
      <div className="space-y-6">
        <div className="p-4 rounded-xl bg-[#0B1A30] text-[#FAFAF7] space-y-2">
          <p className="text-xs font-medium text-[#00D2FF]">
            properties.azuresquid.in
          </p>
          <p className="font-serif text-base font-semibold">
            Stays, Workations &amp; Mountain Spaces
          </p>
          <p className="text-xs text-[#FAFAF7]/75">
            All inquiries and bookings go straight to verified local hosts via WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => {
              close();
              setListSpaceOpen(true);
            }}
            className="w-full mt-2 py-2.5 text-xs font-semibold text-[#0B1A30] bg-[#00D2FF] hover:bg-[#0088FF] hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            List Your Space via WhatsApp
          </button>
        </div>

        <nav aria-label="Menu Categories" className="space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-[#0B1A30]/60 mb-2">
              Browse Sikkim Spaces
            </h3>
            <ul className="divide-y divide-[#0B1A30]/10 text-sm font-medium">
              <li>
                <Link to="/explore" onClick={close} className="block py-2.5 hover:text-[#0088FF]">
                  All Mountain Spaces
                </Link>
              </li>
              {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/explore?category=${cat}`}
                    onClick={close}
                    className="block py-2.5 hover:text-[#0088FF]"
                  >
                    {CATEGORY_LABELS[cat]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#0B1A30]/60 mb-2">
              Community &amp; Guides
            </h3>
            <ul className="divide-y divide-[#0B1A30]/10 text-sm font-medium">
              <li>
                <Link to="/locations" onClick={close} className="block py-2.5 hover:text-[#0088FF]">
                  Sikkim Regions &amp; Permit Guide
                </Link>
              </li>
              <li>
                <Link to="/demands" onClick={close} className="block py-2.5 hover:text-[#0088FF]">
                  Demand Board (Post Requests)
                </Link>
              </li>
              <li>
                <Link to="/saved" onClick={close} className="block py-2.5 hover:text-[#0088FF]">
                  Shortlist ({savedIds.length})
                </Link>
              </li>
              <li>
                <Link to="/terms" onClick={close} className="block py-2.5 text-xs text-[#0B1A30]/70 hover:text-[#0088FF]">
                  Terms &amp; Hospitality Norms
                </Link>
              </li>
              <li>
                <Link to="/privacy" onClick={close} className="block py-2.5 text-xs text-[#0B1A30]/70 hover:text-[#0088FF]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </Sheet>
  );
}
