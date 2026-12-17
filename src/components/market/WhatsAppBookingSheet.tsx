import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import { Sheet } from './Sheet';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useEcosystem } from '../../context/EcosystemContext';
import {
  AZURE_SQUID_CONCIERGE_WHATSAPP,
  formatINR,
  formatListingRateLine,
  whatsappDeepLink,
} from '../../lib/api';
import { apiCreateManagedEnquiry } from '../../lib/ecosystemApi';
import type { CrmEnquiryLead } from '../../types/ecosystem';
import type { WhatsAppInquiryPayload } from '../../types/property';

export function WhatsAppBookingSheet() {
  const { whatsappTarget, closeWhatsAppBooking } = useMarketplace();
  const { actor, refreshWorkspace } = useEcosystem();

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
  const [submittedLead, setSubmittedLead] = useState<CrmEnquiryLead | null>(null);

  useEffect(() => {
    if (!whatsappTarget) return;
    setSubmittedLead(null);
    setError('');
    if (actor?.role === 'customer' && !guestName) {
      setGuestName(actor.name);
      setGuestWhatsapp(actor.phone);
    }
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
        : '6 months'
    );
  }, [whatsappTarget, actor, guestName]);

  if (!whatsappTarget) return null;

  const listing = whatsappTarget;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (guestName.trim().length < 2) {
      setError('Please enter your name so an Asquid advisor can follow up.');
      return;
    }
    setBusy(true);
    try {
      const lead = await apiCreateManagedEnquiry({
        listingId: listing.id,
        guestName: guestName.trim(),
        guestWhatsapp: guestWhatsapp.trim(),
        inquiryType,
        checkInDate,
        durationLabel,
        guestsCount,
        notes: notes.trim(),
      });
      setSubmittedLead(lead);
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit enquiry');
    } finally {
      setBusy(false);
    }
  }

  const conciergeHref = whatsappDeepLink(
    AZURE_SQUID_CONCIERGE_WHATSAPP,
    `Hello Asquid Operations, I submitted enquiry ${
      submittedLead?.enquiryCode ?? ''
    } for "${listing.title}" (${listing.locality}) and would like to coordinate my visit.`
  );

  return (
    <Sheet
      open={Boolean(whatsappTarget)}
      onClose={closeWhatsAppBooking}
      title="Enquire via Asquid Operations"
      tall
    >
      <div className="space-y-5">
        {/* Verified Listing & Managed Privacy Banner */}
        <div className="p-4 rounded-xl bg-[#F3F2EC] border border-[#0B1A30]/10 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-base font-semibold text-[#0B1A30]">
                {listing.title}
              </h3>
              <p className="text-xs text-[#0B1A30]/70 mt-0.5">
                {listing.locality} · Verified Custody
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
            <span className="text-[#0B1A30]/65">Managed CRM &amp; Visit Desk</span>
          </div>
        </div>

        {submittedLead ? (
          <div className="p-5 rounded-xl bg-[#FAFAF7] border border-[#16A34A]/35 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-semibold text-[#1155CC]">
                  {submittedLead.enquiryCode}
                </div>
                <h4 className="font-serif text-base font-semibold text-[#0B1A30] mt-0.5">
                  Enquiry logged in Asquid Operations CRM
                </h4>
                <p className="text-xs text-[#0B1A30]/75 mt-1">
                  An Asquid Relationship Agent will contact you shortly, verify availability with the owner, and coordinate your property visit—keeping your and the owner&apos;s contact details protected.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white border border-[#E4E6E1] space-y-2 text-xs">
              {submittedLead.customerSteps.map((step) => (
                <div key={step.stepNumber} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#0B1A30]">
                    {step.stepNumber}. {step.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#5A687A]">
                    {step.state}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/dashboard?tab=enquiries"
                onClick={closeWhatsAppBooking}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors"
              >
                <span>Track Progress in My Enquiries</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href={conciergeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#0B1A30] bg-white border border-[#E4E6E1] hover:border-[#1FA855] rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#1FA855]" />
                <span>Asquid Desk</span>
              </a>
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
                  Phone / WhatsApp (Staff Only)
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
                  Preferred Check-in / Visit Date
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
                  placeholder="e.g., 5 nights or 6 months"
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
                Requirements for your Asquid advisor
              </label>
              <textarea
                id="wa-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share move-in date, parking needs, meal preferences, or visit timing..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B4532A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#1155CC] rounded-lg transition-colors cursor-pointer"
            >
              <span>{busy ? 'Submitting to Asquid CRM...' : 'Enquire Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </Sheet>
  );
}
