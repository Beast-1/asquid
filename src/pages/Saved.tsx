import { Link } from 'react-router-dom';
import { ListingBlock } from '../components/market/ListingBlock';
import { ClipReveal } from '../components/motion/LusionPrimitives';
import { SeoHead } from '../components/SeoHead';
import { useMarketplace } from '../context/MarketplaceContext';

export function Saved() {
  const { properties, savedIds } = useMarketplace();
  const savedItems = properties.filter((p) => savedIds.includes(p.id));

  return (
    <main className="min-h-screen bg-[#FAFAF7] py-10 pb-20">
      <SeoHead
        title="Saved Shortlist | Azure Squid Properties"
        description="Compare your saved homestays, workation rooms, student PGs, and properties across Sikkim and Darjeeling."
        canonicalPath="/saved"
        noindex
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC] mb-1.5">
            Personal Shortlist
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1A30]">
            Your saved Sikkim spaces
          </h1>
          <p className="text-sm text-[#334155] mt-1">
            Tap the heart on any homestay, workation room, cottage, or cafe floor to compare and message hosts on WhatsApp.
          </p>
        </div>

        {savedItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedItems.map((listing, idx) => (
              <ClipReveal key={listing.id} delay={(idx % 2) * 0.05}>
                <ListingBlock listing={listing} layout="grid" />
              </ClipReveal>
            ))}
          </div>
        ) : (
          <div className="bg-[#F3F2EC] border border-[#E4E6E1] rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#0B1A30]">
              Nothing in your shortlist yet
            </h2>
            <p className="text-sm text-[#334155] max-w-md mx-auto">
              Save mountain stays and workspaces across Gangtok, Pelling, Namchi, and Lachung to compare them side by side.
            </p>
            <Link
              to="/explore"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
              }}
              className="inline-flex px-5 py-2.5 text-sm font-semibold text-white hover:brightness-105 rounded-lg transition-all shadow-sm"
            >
              Browse Sikkim Spaces
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
