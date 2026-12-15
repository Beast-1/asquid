import { useState } from 'react';
import { ExternalLink, MapPin, MessageCircle } from 'lucide-react';
import { Sheet } from './Sheet';
import { formatINR, formatListingRateLine, timeAgo, whatsappDeepLink } from '../../lib/api';
import { SHORT_CATEGORY_LABELS, type DemandItem } from '../../types/property';

function formatBudget(d: DemandItem): string {
  if (d.minBudget != null && d.maxBudget != null) {
    if (d.cadence === 'sale') {
      return `${formatListingRateLine(d.minBudget, 'sale')} – ${formatListingRateLine(d.maxBudget, 'sale')}`;
    }
    const unit = d.cadence === 'night' ? '/night' : '/mo';
    return `${formatINR(d.minBudget)} – ${formatINR(d.maxBudget)}${unit}`;
  }
  if (d.maxBudget != null) return `Up to ${formatListingRateLine(d.maxBudget, d.cadence)}`;
  if (d.minBudget != null) return `From ${formatListingRateLine(d.minBudget, d.cadence)}`;
  return 'Flexible budget';
}

export function DemandCard({ demand }: { demand: DemandItem }) {
  const [replyOpen, setReplyOpen] = useState(false);

  const facts = [
    SHORT_CATEGORY_LABELS[demand.category],
    demand.bedrooms ? `${demand.bedrooms} ${demand.bedrooms === 1 ? 'bedroom' : 'bedrooms'}` : null,
    formatBudget(demand),
  ].filter(Boolean);

  const replyMessage = `Hello ${demand.posterName}, I saw your request on Azure Squid Properties for ${SHORT_CATEGORY_LABELS[demand.category]} in ${demand.place} (${formatBudget(demand)}). I host a matching space in Sikkim—would you like photos and details?`;

  const waHref = whatsappDeepLink(
    demand.whatsappNumber || '919832011402',
    replyMessage
  );

  return (
    <article className="bg-[#FAFAF7] border border-[#E4E6E1] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#0088FF]/40">
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-[#1155CC] font-semibold">
          <MapPin className="w-3.5 h-3.5 text-[#0088FF] shrink-0" />
          <span>{demand.place}, Sikkim</span>
        </div>

        <h3 className="font-serif text-lg font-semibold text-[#0B1A30] leading-snug">
          Looking for {SHORT_CATEGORY_LABELS[demand.category].toLowerCase()} in {demand.place}
        </h3>

        <p className="text-xs font-mono tabular-nums text-[#1E4D3B] font-medium">
          {facts.join(' · ')}
        </p>

        {demand.note && (
          <p className="text-xs text-[#334155] leading-relaxed line-clamp-3">
            {demand.note}
          </p>
        )}
      </div>

      <footer className="pt-3 border-t border-[#E4E6E1] flex items-center justify-between gap-3">
        <span className="text-xs text-[#5A687A] truncate">
          {demand.posterName} · {timeAgo(demand.createdAt)}
        </span>
        <button
          type="button"
          onClick={() => setReplyOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1A30] bg-[#F3F2EC] border border-[#0B1A30]/15 hover:bg-[#1FA855] hover:text-white hover:border-[#1FA855] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>I have a space</span>
        </button>
      </footer>

      <Sheet
        open={replyOpen}
        onClose={() => setReplyOpen(false)}
        title={`Reply to ${demand.posterName} on WhatsApp`}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#0B1A30]/80 leading-relaxed">
            <strong>{demand.posterName}</strong> is looking for{' '}
            <strong>{SHORT_CATEGORY_LABELS[demand.category].toLowerCase()}</strong> in{' '}
            <strong>{demand.place}</strong> ({formatBudget(demand)}).
          </p>

          {demand.note && (
            <div className="p-3.5 rounded-lg bg-[#F3F2EC] border border-[#0B1A30]/10 text-xs text-[#0B1A30]/80">
              &ldquo;{demand.note}&rdquo;
            </div>
          )}

          <div className="p-4 rounded-xl bg-[#F3F2EC] border border-[#1FA855]/30 space-y-3">
            <p className="text-xs text-[#0B1A30]/75">
              Connect directly via WhatsApp to share photos, rent terms, and check-in availability.
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#1FA855] hover:bg-[#178743] rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Reply on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </Sheet>
    </article>
  );
}
