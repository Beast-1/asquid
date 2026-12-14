import { Link } from 'react-router-dom';

export function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF7] py-12 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <Link to="/" className="text-xs font-semibold text-[#0088FF] hover:underline">
            &larr; Back to Azure Squid Properties
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1A30]">
            Terms &amp; Himalayan Hospitality Norms
          </h1>
        </div>

        <div className="space-y-4 text-sm text-[#0B1A30]/80 leading-relaxed">
          <p>
            <strong>Azure Squid Properties (properties.azuresquid.in)</strong> connects travellers, remote workers, and residents with verified Sikkimese and Darjeeling property hosts. Every booking inquiry and rental negotiation happens directly between guest and host via WhatsApp.
          </p>
          <p>
            <strong>Transparent Pricing &amp; Deposits:</strong> Each listing displays its nightly or monthly stay rate alongside any refundable security deposit upfront. Azure Squid Properties does not charge contact-unlock fees or hidden guest booking surcharges.
          </p>
          <p>
            <strong>North Sikkim Permits:</strong> Visits beyond Mangan toward Lachen and Lachung require valid Protected Area Permits (PAP) or Inner Line Permits. Local hosts assist with check-post filings once valid government ID copies are shared ahead of arrival.
          </p>
        </div>
      </div>
    </main>
  );
}

export function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF7] py-12 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <Link to="/" className="text-xs font-semibold text-[#0088FF] hover:underline">
            &larr; Back to Azure Squid Properties
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1A30]">
            Privacy Policy
          </h1>
        </div>

        <div className="space-y-4 text-sm text-[#0B1A30]/80 leading-relaxed">
          <p>
            We store only the information needed to operate your shortlist, Demand Board requests, and WhatsApp inquiry logs inside our Cloudflare database.
          </p>
          <p>
            When you open a WhatsApp booking or inquiry message, your details are transmitted directly to the selected local host&apos;s WhatsApp number so they can confirm availability and house rules with you.
          </p>
        </div>
      </div>
    </main>
  );
}
