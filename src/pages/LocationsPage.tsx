import { useNavigate } from 'react-router-dom';
import { ArrowRight, Info, MapPin, Mountain, Navigation } from 'lucide-react';
import { ClipReveal } from '../components/motion/LusionPrimitives';
import { SeoHead } from '../components/SeoHead';
import { SIKKIM_CLUSTERS } from '../data/sikkimLocations';
import { useMarketplace } from '../context/MarketplaceContext';

export function LocationsPage() {
  const navigate = useNavigate();
  const { properties } = useMarketplace();

  const openLocality = (clusterId: string, locality?: string) => {
    const sp = new URLSearchParams({ cluster: clusterId });
    if (locality) sp.set('locality', locality);
    navigate(`/explore?${sp.toString()}`);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://azure-squid-properties.azure-squid-properties.workers.dev';

  return (
    <main className="min-h-screen bg-[#FAFAF7] py-10 pb-20">
      <SeoHead
        title="Sikkim & Darjeeling Locations & Permits | Azure Squid"
        description="Explore verified stays, PGs, and plots across East, West, South & North Sikkim and Darjeeling foothills with altitude and permit guides."
        canonicalPath="/locations"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'ItemList',
              name: 'Sikkim & Darjeeling Property Corridors',
              itemListElement: SIKKIM_CLUSTERS.map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: c.name,
                description: c.tagline,
                url: `${origin}/explore?cluster=${c.id}`,
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Are Protected Area Permits required for North Sikkim stays?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Lachung, Lachen, and Yumthang require Protected Area Permits (PAP) or Inner Line Permits (ILP), which local hosts and registered tour operators coordinate with valid ID.',
                  },
                },
              ],
            },
          ],
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC]">
            Sikkim &amp; Darjeeling Regional Corridors
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1A30]">
            Valleys, transit hubs &amp; North Sikkim permits
          </h1>
          <p className="text-sm text-[#334155] leading-relaxed">
            Every region of Sikkim carries its own altitude, winter warmth, internet reliability, and travel access. Explore each cluster below or jump straight into active verified listings.
          </p>
        </div>

        <div className="space-y-6">
          {SIKKIM_CLUSTERS.map((cluster, idx) => {
            const count = properties.filter((p) => p.clusterId === cluster.id).length;
            return (
              <ClipReveal key={cluster.id} delay={idx * 0.04}>
                <section
                  className="bg-[#F3F2EC] border border-[#E4E6E1] rounded-xl p-6 space-y-5"
                >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-2xl font-semibold text-[#0B1A30]">
                        {cluster.name}
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-[#1155CC] font-normal">
                        {cluster.elevationRange} · {count} active{' '}
                        {count === 1 ? 'listing' : 'listings'}
                      </span>
                    </div>
                    <p className="text-sm text-[#334155]">{cluster.tagline}</p>
                    <p className="text-xs text-[#5A687A] flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-[#0088FF]" />
                      <span>{cluster.transitGateway}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLocality(cluster.id)}
                    className="self-start inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Mountain className="w-4 h-4" />
                    <span>Explore {cluster.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {cluster.localities.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => openLocality(cluster.id, loc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B1A30] bg-[#FAFAF7] border border-[#0B1A30]/12 hover:border-[#0088FF] rounded-lg transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-[#0088FF]" />
                      <span>{loc}</span>
                    </button>
                  ))}
                </div>

                {cluster.permitRequired && cluster.permitSummary && (
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-[#FAFAF7] border border-[#0B1A30]/12 text-xs text-[#0B1A30]/85 leading-relaxed">
                    <Info className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#0B1A30]">
                        Protected Area Permit / ILP Requirement:{' '}
                      </strong>
                      {cluster.permitSummary}
                    </div>
                  </div>
                )}
                </section>
              </ClipReveal>
            );
          })}
        </div>
      </div>
    </main>
  );
}
