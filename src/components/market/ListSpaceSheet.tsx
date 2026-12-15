import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AZURE_SQUID_CONCIERGE_WHATSAPP, whatsappDeepLink } from '../../lib/api';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import { CATEGORY_LABELS, type PropertyCategory } from '../../types/property';

export function ListSpaceSheet() {
  const { listSpaceOpen, setListSpaceOpen, listSpaceIntent } = useMarketplace();
  const [hostName, setHostName] = useState('');
  const [locality, setLocality] = useState('Gangtok (Deorali)');
  const [category, setCategory] = useState<PropertyCategory>('homestay');
  const [rateSummary, setRateSummary] = useState('');

  useEffect(() => {
    if (!listSpaceOpen) return;
    if (listSpaceIntent === 'sale') {
      setCategory('plot');
    } else {
      setCategory((prev) => (prev === 'plot' ? 'homestay' : prev));
    }
  }, [listSpaceOpen, listSpaceIntent]);

  const isSale = category === 'plot';

  const message = [
    'Hello Azure Squid Properties Team,',
    isSale
      ? 'I would like to list or request a valuation for my Land / Heritage Home on properties.azuresquid.in:'
      : 'I would like to list my Sikkim / Darjeeling space on properties.azuresquid.in:',
    `• Owner / Host Name: ${hostName.trim() || '(Local Custodian)'}`,
    `• Category: ${CATEGORY_LABELS[category]}`,
    `• Locality: ${locality}`,
    rateSummary.trim()
      ? `• ${isSale ? 'Plot Size, Road Access & Guide Price' : 'Expected Rate & Deposit'}: ${rateSummary.trim()}`
      : null,
    '',
    isSale
      ? 'Please coordinate the on-ground verification and valuation walkthrough on WhatsApp.'
      : 'Please share the Verified Local Host onboarding steps on WhatsApp.',
  ]
    .filter((l) => l !== null)
    .join('\n');

  const waHref = whatsappDeepLink(AZURE_SQUID_CONCIERGE_WHATSAPP, message);

  return (
    <Sheet
      open={listSpaceOpen}
      onClose={() => setListSpaceOpen(false)}
      title={
        isSale
          ? 'Sell a Plot or Heritage Home · Valuation'
          : 'List Your Space or PG via WhatsApp'
      }
      tall
    >
      <div className="space-y-5">
        <div className="p-4 rounded-xl bg-[#0B1A30] text-[#FAFAF7] space-y-2">
          <p className="text-xs font-medium text-[#00D2FF]">
            {isSale
              ? 'On-Ground Survey & Paperwork Verification'
              : 'Zero Listing Commission · Direct WhatsApp Guests'}
          </p>
          <h3 className="font-serif text-lg font-semibold leading-snug">
            {isSale
              ? 'Request a Plot or Heritage Home Listing & Valuation'
              : 'Direct WhatsApp Onboarding for Stays, Flats & PGs'}
          </h3>
          <p className="text-xs text-[#FAFAF7]/80 leading-relaxed">
            {isSale
              ? 'Our team reviews decimal area, road width access, Parja/Khatiyan or freehold deeds in person and connects you directly with verified buyers and restorers.'
              : 'Local custodians verify photos, fiber speeds, and deposit terms within 24 hours—connecting guests, remote workers, and students directly on WhatsApp.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10">
            <ShieldCheck className="w-4 h-4 text-[#1E4D3B] mb-1" />
            <div className="font-semibold text-[#0B1A30]">On-Ground Check</div>
            <p className="text-[#0B1A30]/65 mt-0.5">
              {isSale ? 'Title, road & survey verified' : 'Sikkim ID & property checked'}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10">
            <CheckCircle2 className="w-4 h-4 text-[#0088FF] mb-1" />
            <div className="font-semibold text-[#0B1A30]">Transparent Terms</div>
            <p className="text-[#0B1A30]/65 mt-0.5">
              {isSale ? 'Clear valuation guidance' : 'Upfront rates & deposits'}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10">
            <MessageCircle className="w-4 h-4 text-[#1FA855] mb-1" />
            <div className="font-semibold text-[#0B1A30]">WhatsApp Direct</div>
            <p className="text-[#0B1A30]/65 mt-0.5">No middleman brokerage</p>
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label htmlFor="ls-name" className="block text-xs font-semibold text-[#0B1A30]/80 mb-1">
              Your Name
            </label>
            <input
              id="ls-name"
              type="text"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="e.g., Passang Bhutia"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ls-cat" className="block text-xs font-semibold text-[#0B1A30]/80 mb-1">
                Property Category
              </label>
              <select
                id="ls-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              >
                {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ls-loc" className="block text-xs font-semibold text-[#0B1A30]/80 mb-1">
                Town / Locality
              </label>
              <select
                id="ls-loc"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              >
                {SIKKIM_CLUSTERS.flatMap((c) => c.localities).map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ls-rate" className="block text-xs font-semibold text-[#0B1A30]/80 mb-1">
              {isSale
                ? 'Plot Size (Decimals / Sq Ft), Road Width & Guide Price'
                : 'Rate & Security Deposit Summary (optional)'}
            </label>
            <input
              id="ls-rate"
              type="text"
              value={rateSummary}
              onChange={(e) => setRateSummary(e.target.value)}
              placeholder={
                isSale
                  ? 'e.g., 5.5 decimals in Ranka, 16 ft paved road, ₹38L'
                  : 'e.g., ₹7,500/month PG or ₹3,200/night cottage'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
            />
          </div>
        </div>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1FA855] hover:bg-[#178743] rounded-lg transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>
            {isSale ? 'Request Valuation & Listing on WhatsApp' : 'Send Property Details on WhatsApp'}
          </span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </Sheet>
  );
}
