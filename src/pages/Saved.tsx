import { Link } from 'react-router-dom';
import { ListingBlock } from '../components/market/ListingBlock';
import { useMarketplace } from '../context/MarketplaceContext';

export function Saved() {
  const { properties, savedIds } = useMarketplace();
  const savedItems = properties.filter((p) => savedIds.includes(p.id));

  return (
    <main className="min-h-screen bg-[#FAFAF7] py-10 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#0088FF] mb-1">
            Personal Shortlist
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1A30]">
            Your saved Sikkim spaces
          </h1>
          <p className="text-sm text-[#0B1A30]/75 mt-1">
            Tap the heart on any homestay, workation room, cottage, or cafe floor to compare and message hosts on WhatsApp.
          </p>
        </div>

        {savedItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedItems.map((listing) => (
              <ListingBlock key={listing.id} listing={listing} layout="grid" />
            ))}
          </div>
        ) : (
          <div className="bg-[#F5F4EE] border border-[#0B1A30]/12 rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#0B1A30]">
              Nothing in your shortlist yet
            </h2>
            <p className="text-sm text-[#0B1A30]/70 max-w-md mx-auto">
              Save mountain stays and workspaces across Gangtok, Pelling, Namchi, and Lachung to compare them side by side.
            </p>
            <Link
              to="/explore"
              className="inline-flex px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors"
            >
              Browse Sikkim Spaces
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
