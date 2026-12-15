import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';

const TERMS_SECTIONS = [
  {
    num: '01',
    title: 'Intermediary Platform Role & IT Act Safe Harbor',
    body: [
      'Azure Squid Properties (properties.azuresquid.in) operates strictly as a neutral online intermediary within the meaning of Section 2(1)(w) and Section 79 of the Information Technology Act, 2000 (India) and applicable intermediary rules. We provide a discovery and listing bulletin board connecting prospective guests, tenants, and buyers with independent local hosts, landlords, and property owners across Sikkim, Darjeeling, and surrounding regions.',
      'Azure Squid Properties does not own, manage, lease, supervise, insure, or control any listed property, nor do we initiate, select, or modify the commercial terms agreed between parties. Every booking, site visit, rental negotiation, lease execution, and sale agreement takes place directly between you and the respective host, owner, or seller.',
    ],
  },
  {
    num: '02',
    title: 'No Agency, Brokerage, Fiduciary, or Escrow Relationship',
    body: [
      'Nothing on this platform creates an agency, brokerage, partnership, joint venture, employment, escrow, or fiduciary relationship between Azure Squid Properties and any guest, tenant, buyer, host, or seller. We do not hold funds in trust, act as a real estate regulatory agent, or possess authority to legally bind any property owner or visitor.',
    ],
  },
  {
    num: '03',
    title: 'Zero Liability for Property Damage (Before, During, or After Involvement)',
    body: [
      'Azure Squid Properties shall not be held responsible or liable for any physical, structural, environmental, or financial damage, loss, theft, vandalism, or deterioration occurring to any property—whether before, during, or after our listing, introduction, site visit, or platform involvement.',
      'All matters relating to property condition, handover inspections, security deposits, repairs, wear and tear, third-party acts, or guest/tenant negligence are strictly between the property owner/host and the occupying guest, tenant, or buyer. Featuring a property or introducing parties creates no bailment, warranty, or insurance coverage of any kind.',
    ],
  },
  {
    num: '04',
    title: 'Natural Disasters, Man-Made Events & Force Majeure',
    body: [
      'Given the Himalayan terrain and broader operational realities, Azure Squid Properties bears zero liability for any loss, injury, death, property damage, travel disruption, cancellation, or expense arising directly or indirectly from natural or man-made events beyond our control.',
      'This includes, without limitation: earthquakes, landslides, mudslides, cloudbursts, flash floods, snowstorms, severe weather, forest fires, roadblocks, power or fiber-optic outages, structural failures, fire, civil unrest, strikes (bandhs), governmental lockdowns, permit revocations, accidents, or acts of third parties.',
    ],
  },
  {
    num: '05',
    title: 'Personal Safety & Voluntary Assumption of Risk',
    body: [
      'Mountain travel, hillside properties, stairs, balconies, heating appliances, rural access roads, and construction/restoration sites carry inherent physical and environmental risks. By visiting, staying at, inspecting, or transacting over any listed property, you voluntarily assume all risks of personal injury, illness, altitude effects, accident, property loss, or death, and release Azure Squid Properties from all related responsibility.',
    ],
  },
  {
    num: '06',
    title: 'Independent Verification, Legal Title & Permits',
    body: [
      'Listing details—including photographs, area measurements, road access, fiber speeds, rates, and deed summaries—are provided for informational convenience and rely substantially on owner disclosures at a single point in time. All listings and Demand Board entries are provided strictly on an "as-is" and "as-available" basis without warranties of merchantability, fitness, legality, or title.',
      'Guests, tenants, and buyers are solely responsible for conducting independent physical inspections, verifying land records/titles, confirming local tenancy or Sikkim land-transfer regulations, and securing required Protected Area Permits (PAP) or Inner Line Permits (ILP) prior to travel or payment.',
    ],
  },
  {
    num: '07',
    title: 'Off-Platform Dealings, Payments & Third-Party Links',
    body: [
      'When you open a WhatsApp conversation, external map link, or direct call with a host, owner, or Demand Board poster, you interact exclusively with a third party outside our control. Any rent, tariff, advance, security deposit, or purchase payment is settled directly at your own risk.',
      'Azure Squid Properties is not liable for off-platform misrepresentations, identity impersonation, payment fraud, non-refunded deposits, sudden cancellations, or failure to deliver possession.',
    ],
  },
  {
    num: '08',
    title: 'General Release of User Disputes',
    body: [
      'In the event of any dispute, claim, or disagreement between you and one or more hosts, owners, sellers, guests, or tenants, you irrevocably release Azure Squid Properties, its founders, operators, and affiliates from all claims, demands, and damages (actual and consequential) of every kind and nature, known and unknown, arising out of or connected with such dispute.',
    ],
  },
  {
    num: '09',
    title: 'Indemnification & Limitation of Liability',
    body: [
      'You agree to defend, indemnify, and hold harmless Azure Squid Properties, its operators, team members, and affiliates from and against any claims, demands, property damage lawsuits, personal injury claims, regulatory penalties, or legal fees arising from your stay, tenancy, visit, listing content, breach of these Terms, or off-platform dealings.',
      'To the maximum extent permitted under applicable Indian law, Azure Squid Properties disclaims all direct, indirect, incidental, special, punitive, and consequential damages, and our total aggregate liability for any claim arising out of or relating to the platform shall be zero (or strictly capped at any direct platform service fee, if any, actually paid to us in the preceding 30 days).',
    ],
  },
  {
    num: '10',
    title: 'Listing Removal, Severability & Survival',
    body: [
      'Azure Squid Properties reserves the absolute right to edit, suspend, or remove any listing or Demand Board post at any time without prior notice or liability. If any provision of these Terms is found unenforceable under applicable law, that provision shall be modified to the minimum extent necessary and all remaining protections shall remain in full force and effect, surviving any termination of your use of the platform.',
    ],
  },
];

export function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF7] py-12 pb-24">
      <SeoHead
        title="Terms & Platform Norms | Azure Squid Properties"
        description="Intermediary platform terms, mountain stay safety advisories, and listing guidelines for Azure Squid Properties."
        canonicalPath="/terms"
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2.5">
          <Link to="/" className="text-xs font-semibold text-[#1155CC] hover:underline">
            &larr; Back to Azure Squid Properties
          </Link>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A] pt-1">
            Platform Terms &amp; Liability Notice
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1A30] leading-tight">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-[#334155] leading-relaxed">
            Please read these terms carefully before browsing listings, scheduling visits, or contacting hosts and sellers through Azure Squid Properties. By accessing or using this platform, you acknowledge and agree to the intermediary terms below.
          </p>
        </div>

        <div className="bg-[#F3F2EC] border border-[#E4E6E1] rounded-2xl p-5 sm:p-6 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1155CC] font-semibold">
            Summary Notice
          </p>
          <p className="text-sm text-[#0B1A30] leading-relaxed">
            Azure Squid Properties acts solely as a neutral intermediary listing and connection platform. We are not responsible for any property damage (before, during, or after our involvement), disputes between parties, or losses caused by natural or man-made disasters.
          </p>
        </div>

        <div className="divide-y divide-[#E4E6E1] border-t border-b border-[#E4E6E1]">
          {TERMS_SECTIONS.map((sec) => (
            <section key={sec.title} className="py-6 space-y-2.5">
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#0B1A30]">
                {sec.title}
              </h2>
              <div className="space-y-2.5 text-sm text-[#334155] leading-relaxed">
                {sec.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="text-xs text-[#5A687A] leading-relaxed">
          Governing Law &amp; Jurisdiction: These Terms are governed by the laws of India, with exclusive jurisdiction vested in the competent courts of Gangtok, Sikkim.
        </p>
      </div>
    </main>
  );
}

export function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF7] py-12 pb-20">
      <SeoHead
        title="Privacy Policy | Azure Squid Properties"
        description="How Azure Squid Properties handles shortlists, Demand Board posts, and managed property enquiries."
        canonicalPath="/privacy"
      />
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
