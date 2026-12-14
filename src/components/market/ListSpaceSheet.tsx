import { useState } from 'react';
import { CheckCircle2, ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AZURE_SQUID_CONCIERGE_WHATSAPP, whatsappDeepLink } from '../../lib/api';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import { CATEGORY_LABELS, type PropertyCategory } from '../../types/property';

export function ListSpaceSheet() {
  const { listSpaceOpen, setListSpaceOpen } = useMarketplace();
  const [hostName, setHostName] = useState('');
  const [locality, setLocality] = useState('Gangtok (Deorali)');
  const [category, setCategory] = useState<PropertyCategory>('homestay');
  const [rateSummary, setRateSummary] = useState('');

  const message = [
    'Hello Azure Squid Properties Team,',
    'I would like to list my Sikkim / Darjeeling space on properties.azuresquid.in:',
    `• Host Name: ${hostName.trim() || '(Local Host)'}`,
    `• Category: ${CATEGORY_LABELS[category]}`,
    `• Locality: ${locality}`,
    rateSummary.trim() ? `• Expected Rate & Deposit: ${rateSummary.trim()}` : null,
    '',
    'Please share the Verified Local Host onboarding steps on WhatsApp.',
  ]
    .filter((l) => l !== null)
    .join('\n');

  const waHref = whatsappDeepLink(AZURE_SQUID_CONCIERGE_WHATSAPP, message);

  return (
    <Sheet
      open={listSpaceOpen}
      onClose={() => setListSpaceOpen(false)}
      title="List Your Sikkim Space via WhatsApp"
      tall
    >
      <div className="space-y-5">
        <div className="p-4 rounded-xl bg-[#0B1A30] text-[#FAFAF7] space-y-2">
          <p className="text-xs font-medium text-[#00D2FF]">
            Self-Serve Host Dashboard Coming Next Release
          </p>
          <h3 className="font-serif text-lg font-semibold leading-snug">
            Direct WhatsApp Onboarding for Sikkimese Hosts
          </h3>
          <p className="text-xs text-[#FAFAF7]/80 leading-relaxed">
            Our dedicated host &amp; tenant dashboards arrive in our next phase. Right now, local custodians verify and publish listings in under 24 hours directly on WhatsApp—zero listing fees.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-[#F5F4EE] border border-[#0B1A30]/10">
            <ShieldCheck className="w-4 h-4 text-[#1E4D3B] mb-1" />
            <div className="font-semibold text-[#0B1A30]">Verified Local Host</div>
            <p className="text-[#0B1A30]/65 mt-0.5">Sikkim ID &amp; phone verified</p>
          </div>
          <div className="p-3 rounded-lg bg-[#F5F4EE] border border-[#0B1A30]/10">
            <CheckCircle2 className="w-4 h-4 text-[#0088FF] mb-1" />
            <div className="font-semibold text-[#0B1A30]">Azure Squid Certified</div>
            <p className="text-[#0B1A30]/65 mt-0.5">Fiber, heater &amp; geyser checked</p>
          </div>
          <div className="p-3 rounded-lg bg-[#F5F4EE] border border-[#0B1A30]/10">
            <MessageCircle className="w-4 h-4 text-[#1FA855] mb-1" />
            <div className="font-semibold text-[#0B1A30]">WhatsApp Direct</div>
            <p className="text-[#0B1A30]/65 mt-0.5">Guests message you straight</p>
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
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F4EE] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ls-cat" className="block text-xs font-semibold text-[#0B1A30]/80 mb-1">
                Space Category
              </label>
              <select
                id="ls-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F4EE] border border-[#0B1A30]/15 rounded-lg"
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
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F4EE] border border-[#0B1A30]/15 rounded-lg"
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
              Rate &amp; Security Deposit Summary (optional)
            </label>
            <input
              id="ls-rate"
              type="text"
              value={rateSummary}
              onChange={(e) => setRateSummary(e.target.value)}
              placeholder="e.g., ₹22,000/month, ₹10,000 refundable deposit"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F4EE] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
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
          <span>Send Property Details on WhatsApp</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </Sheet>
  );
}
