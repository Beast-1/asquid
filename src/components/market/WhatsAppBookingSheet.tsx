import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { apiLogWhatsAppInquiry, formatINR, formatListingRateLine, whatsappDeepLink } from '../../lib/api';
import type { WhatsAppInquiryPayload } from '../../types/property';

export function WhatsAppBookingSheet() {
  const { whatsappTarget, closeWhatsAppBooking } = useMarketplace();
  const [guestName, setGuestName] = useState('');
  const [guestWhatsapp, setGuestWhatsapp] = useState('');
  const [inquiryType, setInquiryType] =
    useState<WhatsAppInquiryPayload['inquiryType']>('Book Stay Dates');
  const [checkInDate, setCheckInDate] = useState('');
  const [durationLabel, setDurationLabel] = useState('1 month');
  const [guestsCount, setGuestsCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preparedUrl, setPreparedUrl] = useState('');

  useEffect(() => {
    if (!whatsappTarget) return;
    setPreparedUrl('');
    setError('');
    setInquiryType(
      whatsappTarget.cadence === 'sale'
        ? 'Plot / Home Valuation & Visit'
        : whatsappTarget.cadence === 'night'
        ? 'Book Stay Dates'
        : whatsappTarget.category === 'pg'
        ? 'Monthly / PG Inquiry'
        : 'Monthly / Commercial Inquiry'
    );
    setDurationLabel(
      whatsappTarget.cadence === 'sale'
        ? 'Site visit & title check'
        : whatsappTarget.cadence === 'night'
        ? '3 nights'
        : '3 months'
    );
  }, [whatsappTarget]);

  if (!whatsappTarget) return null;

  const listing = whatsappTarget;

  function buildMessage() {
    const lines = [
      `Hello ${listing.host.name},`,
      `I found "${listing.title}" (${listing.locality}) on Azure Squid Properties (properties.azuresquid.in).`,
      `• Inquiry Type: ${inquiryType}`,
      `• Guest Name: ${guestName.trim()}`,
      checkInDate ? `• Preferred Start / Check-in: ${checkInDate}` : null,
      durationLabel ? `• Duration: ${durationLabel}` : null,
      `• Guests / Team Size: ${guestsCount}`,
      `• Listed Guide Rate: ${formatListingRateLine(listing.rate, listing.cadence)} (${listing.depositNote})`,
      notes.trim() ? `• Notes: ${notes.trim()}` : null,
      '',
      'Please let me know availability and next steps for booking.',
    ];
    return lines.filter((l) => l !== null).join('\n');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (guestName.trim().length < 2) {
      setError('Please enter your name so the host knows who is writing.');
      return;
    }
    setBusy(true);
    try {
      await apiLogWhatsAppInquiry({
        listingId: listing.id,
        guestName: guestName.trim(),
        guestWhatsapp: guestWhatsapp.trim(),
        inquiryType,
        checkInDate,
        durationLabel,
        guestsCount,
        notes: notes.trim(),
      });
      setPreparedUrl(whatsappDeepLink(listing.host.whatsappNumber, buildMessage()));
    } catch {
      // Even if logging hits a transient error, still generate the direct WhatsApp link
      setPreparedUrl(whatsappDeepLink(listing.host.whatsappNumber, buildMessage()));
    } finally {
      setBusy(false);
    }
  }

  const quickDirectUrl = whatsappDeepLink(
    listing.host.whatsappNumber,
    `Hello ${listing.host.name}, I saw "${listing.title}" in ${listing.locality} on Azure Squid Properties (${formatListingRateLine(listing.rate, listing.cadence)}) and would like to inquire.`
  );

  return (
    <Sheet
      open={Boolean(whatsappTarget)}
      onClose={closeWhatsAppBooking}
      title="WhatsApp Inquiry & Booking"
      tall
    >
      <div className="space-y-5">
        {/* Host & Transparent Pricing Summary */}
        <div className="p-4 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/10 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-base font-semibold text-[#0B1A30]">
                {listing.title}
              </h3>
              <p className="text-xs text-[#0B1A30]/70 mt-0.5">
                {listing.locality} · {listing.host.headline}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-sm font-semibold tabular-nums text-[#0B1A30]">
                {formatListingRateLine(listing.rate, listing.cadence)}
              </p>
              <p className="text-[11px] text-[#0B1A30]/65">
                {listing.cadence === 'sale'
                  ? listing.docsStatus ?? 'Verified Docs'
                  : listing.securityDeposit > 0
                  ? `${formatINR(listing.securityDeposit)} deposit`
                  : 'Zero deposit'}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#0B1A30]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E4D3B]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {listing.trustBadges.join(' · ')}
            </span>
            <span className="text-[#0B1A30]/65">{listing.host.responseTime}</span>
          </div>
        </div>

        {preparedUrl ? (
          <div className="p-5 rounded-xl bg-[#F3F2EC] border border-[#1FA855]/35 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#1FA855] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-serif text-base font-semibold text-[#0B1A30]">
                  Your WhatsApp booking message is ready
                </h4>
                <p className="text-xs text-[#0B1A30]/75 mt-1">
                  Tap below to open WhatsApp directly with {listing.host.name}. All inquiries and stay confirmations happen directly on WhatsApp with zero platform booking fee.
                </p>
              </div>
            </div>

            <pre className="p-3.5 rounded-lg bg-[#FAFAF7] border border-[#0B1A30]/10 text-xs text-[#0B1A30]/85 whitespace-pre-wrap font-sans leading-relaxed">
              {buildMessage()}
            </pre>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={preparedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1FA855] hover:bg-[#178743] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setPreparedUrl('')}
                className="px-4 py-3 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#0B1A30]/15 rounded-lg hover:bg-white cursor-pointer"
              >
                Edit details
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B1A30]/80 mb-2">
                What would you like to do?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    'Book Stay Dates',
                    'Schedule Property Visit',
                    'Monthly / PG Inquiry',
                    'Plot / Home Valuation & Visit',
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setInquiryType(mode)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-center transition-colors cursor-pointer ${
                      inquiryType === mode
                        ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                        : 'bg-[#F3F2EC] text-[#0B1A30]/80 border-[#0B1A30]/12 hover:border-[#0088FF]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="wa-guest-name"
                  className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
                >
                  Your Name *
                </label>
                <input
                  id="wa-guest-name"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g., Rohan Sharma"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                />
              </div>

              <div>
                <label
                  htmlFor="wa-guest-phone"
                  className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
                >
                  Your WhatsApp Number
                </label>
                <input
                  id="wa-guest-phone"
                  type="tel"
                  value={guestWhatsapp}
                  onChange={(e) => setGuestWhatsapp(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                />
              </div>

              <div>
                <label
                  htmlFor="wa-checkin"
                  className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
                >
                  Preferred Check-in / Start Date
                </label>
                <input
                  id="wa-checkin"
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                />
              </div>

              <div>
                <label
                  htmlFor="wa-duration"
                  className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
                >
                  Stay Duration
                </label>
                <input
                  id="wa-duration"
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="e.g., 5 nights or 3 months"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wa-guests"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Guests / Team Members
              </label>
              <select
                id="wa-guests"
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'person' : 'people'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wa-notes"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Questions or preferences for {listing.host.name}
              </label>
              <textarea
                id="wa-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ask about fiber upload speeds, dinner meals, North Sikkim permits, or cab pickup..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B4532A]">
                {error}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1FA855] hover:bg-[#178743] rounded-lg transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{busy ? 'Preparing WhatsApp...' : 'Prepare & Book via WhatsApp'}</span>
              </button>

              <a
                href={quickDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#0B1A30] bg-[#F3F2EC] border border-[#0B1A30]/15 hover:border-[#1FA855] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Quick Chat</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </form>
        )}
      </div>
    </Sheet>
  );
}
