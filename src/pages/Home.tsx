import { ArrowRight, Building2, Compass, Eye, ShieldCheck } from 'lucide-react';
import { ArchitecturalPlanHero } from '../components/ArchitecturalPlanHero';
import {
  MagneticWrap,
  ScrollProgressBar,
  SikkimMarqueeTicker,
} from '../components/motion/LusionPrimitives';
import { GlidingDeckStage } from '../components/market/GlidingDeckStage';
import { GlidingPortfolioStage } from '../components/market/GlidingPortfolioStage';
import { IntentSwitcherBand } from '../components/market/IntentSwitcherBand';
import { PlotsHeritageBand } from '../components/market/PlotsHeritageBand';
import { RentalsPgsBand } from '../components/market/RentalsPgsBand';
import { SeoHead } from '../components/SeoHead';
import { useMarketplace } from '../context/MarketplaceContext';

const TRUST_PILLARS = [
  {
    num: '01',
    title: 'On-Ground Verification',
    body: 'Real daylight photographs, tested fiber speeds, water reserves, road width measurements, and ownership paperwork checked directly.',
    icon: ShieldCheck,
    iconClass: 'text-[#1E4D3B]',
  },
  {
    num: '02',
    title: 'Transparent Pricing',
    body: 'Direct owner, host, and family rates with upfront refundable deposits, zero hidden brokerage, and clear lease or sale terms.',
    icon: Compass,
    iconClass: 'text-[#0088FF]',
  },
  {
    num: '03',
    title: 'Architectural Eye',
    body: 'Consistent curation standards across every price point—from student PGs in Tadong to sunlit workation studios and heritage timber restorations.',
    icon: Eye,
    iconClass: 'text-[#7C4D2B]',
  },
];

function scrollToSection(sectionId: string) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function Home() {
  const { properties, openListSpace } = useMarketplace();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://azure-squid-properties.azure-squid-properties.workers.dev';
  const featuredList = properties.slice(0, 8).map((p, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    url: `${origin}/listing/${p.id}`,
    name: p.title,
  }));

  return (
    <main className="min-h-screen bg-transparent">
      <SeoHead
        title="Azure Squid Properties — Stays, PGs & Land in Sikkim"
        description="Browse verified mountain homestays, workation rooms, student PGs, flats, and surveyed land across Sikkim & Darjeeling with Azure Squid Properties."
        canonicalPath="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'RealEstateAgent',
              name: 'Azure Squid Properties',
              url: `${origin}/`,
              image: `${origin}/og-cover.jpg`,
              logo: `${origin}/assets/brand/squid-mark.png`,
              description:
                'Verified mountain homestays, workation rooms, student PGs, long-term rentals, and surveyed plots across Sikkim and Darjeeling.',
              areaServed: ['Gangtok', 'Pelling', 'Namchi', 'Lachung', 'Darjeeling', 'Kalimpong'],
            },
            {
              '@type': 'WebSite',
              name: 'Azure Squid Properties',
              url: `${origin}/`,
              potentialAction: {
                '@type': 'SearchAction',
                target: `${origin}/explore?q={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': 'ItemList',
              name: 'Featured Verified Sikkim & Darjeeling Properties',
              itemListElement: featuredList,
            },
          ],
        }}
      />
      <ScrollProgressBar />

      {/* Entire transparent landing page floating over the pinned architectural building backdrop; only Footer stays opaque */}
      <ArchitecturalPlanHero
        listingCount={properties.length}
        onExploreSpaces={() => scrollToSection('intent-switcher')}
        onBuyOrList={() => scrollToSection('plots-heritage')}
      >
        <div className="relative z-20 -mt-[84svh] sm:-mt-[82svh] bg-transparent">
          <IntentSwitcherBand onJumpToSection={scrollToSection} />
          <GlidingPortfolioStage properties={properties} />

          {/* Editorial Corridor Ticker */}
          <SikkimMarqueeTicker />

          {/* 4. Verified Long-Term Rentals & PGs */}
          <RentalsPgsBand properties={properties} />

          {/* 5. Plots & Heritage Homes for Sale */}
          <PlotsHeritageBand properties={properties} />

          {/* 6. Why Azure Squid — 3D Flip Verification & Standards Deck */}
          <GlidingDeckStage
            items={TRUST_PILLARS}
            getKey={(pillar) => pillar.num}
            mode="flip"
            stepVh={34}
            deckMinHeightClass="min-h-[250px] sm:min-h-[296px]"
            sectionClassName="bg-[#FAFAF7]/88 backdrop-blur-sm border-t border-[#0B1A30]/10"
            ariaLabelledBy="trust-pillars-heading"
            cardAriaNoun="verification standard"
            renderHeader={() => null}
            splitAside={
              <>
                <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC]">
                  Why Azure Squid
                </p>
                <h2
                  id="trust-pillars-heading"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30] leading-tight [text-wrap:balance]"
                >
                  One standard across stays, student PGs &amp; mountain land.
                </h2>
                <p className="text-sm text-[#334155] leading-relaxed">
                  Whether booking a winter workation in Gangtok, checking PG deposits near Sikkim University, or inspecting a terraced plot in Pelling—every listing shares the same verification rigor.
                </p>
                <div className="pt-1">
                  <MagneticWrap>
                    <button
                      type="button"
                      onClick={() => openListSpace('rental')}
                      style={{
                        backgroundImage:
                          'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white hover:brightness-105 rounded-lg transition-all cursor-pointer shadow-sm"
                    >
                      <span>List or inquire via WhatsApp</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </MagneticWrap>
                </div>
              </>
            }
            renderCard={(pillar) => {
              const Icon = pillar.icon;
              return (
                <div className="w-full min-h-[244px] sm:min-h-[290px] bg-white/95 border border-[#0B1A30]/10 rounded-2xl sm:rounded-3xl p-7 sm:p-10 flex flex-col justify-between gap-8 shadow-[0_18px_46px_-26px_rgba(11,26,48,0.16)]">
                  <div className="flex items-center justify-start">
                    <span className="w-11 h-11 rounded-xl bg-[#FAFAF7]/80 border border-[#0B1A30]/10 inline-flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${pillar.iconClass}`} />
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                      {pillar.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#334155] leading-relaxed max-w-xl">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              );
            }}
          />

          {/* 7. Owner / Seller Dual Callout */}
          <section
            id="owner-callout"
            aria-labelledby="owner-callout-heading"
            className="bg-[#FAFAF7]/92 backdrop-blur-sm border-t border-[#0B1A30]/10 py-14 sm:py-20 scroll-mt-20"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-6 sm:mb-8">
                <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC] mb-1">
                  Partner With Azure Squid
                </p>
                <h2
                  id="owner-callout-heading"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30]"
                >
                  Direct owner &amp; seller onboarding
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 bg-white/95 border border-[#0B1A30]/10 rounded-2xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#0B1A30]/10 shadow-[0_14px_36px_-22px_rgba(11,26,48,0.14)]">
                <div className="p-6 sm:p-9 flex flex-col justify-between gap-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                      Rentals, Stays &amp; PGs
                    </p>
                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                      Have a Stay, Flat, or PG?
                    </h3>
                    <p className="text-sm text-[#334155] leading-relaxed max-w-md">
                      Onboard your homestay, workation studio, family flat, or student PG in under 24 hours with zero listing fee and direct WhatsApp guest inquiries.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => openListSpace('rental')}
                      style={{
                        backgroundImage:
                          'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
                      }}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white hover:brightness-105 rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      <span>List for monthly or nightly guests</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 sm:p-9 flex flex-col justify-between gap-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5A687A]">
                      Land &amp; Heritage Sales
                    </p>
                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
                      Selling a Plot or Old Home?
                    </h3>
                    <p className="text-sm text-[#334155] leading-relaxed max-w-md">
                      Share basic road width, decimal area, and deed summary to schedule an on-ground architectural documentation check and buyer valuation.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => openListSpace('sale')}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#0B1A30] bg-[#FAFAF7]/85 border border-[#0B1A30]/12 hover:border-[#0088FF] hover:text-[#1155CC] rounded-xl transition-colors cursor-pointer"
                    >
                      <Building2 className="w-4 h-4 text-[#0088FF]" />
                      <span>Request a listing &amp; valuation</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </ArchitecturalPlanHero>
    </main>
  );
}
