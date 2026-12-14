import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Mountain,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { ArchitecturalPlanHero } from '../components/ArchitecturalPlanHero';
import {
  ClipReveal,
  MagneticWrap,
  ScrollProgressBar,
  SikkimMarqueeTicker,
} from '../components/motion/LusionPrimitives';
import { HeroSearchDock } from '../components/market/HeroSearchDock';
import { NewListings } from '../components/market/NewListings';
import { DemandCard } from '../components/market/DemandCard';
import { DemandForm } from '../components/market/DemandForm';
import { LocationPicker } from '../components/LocationPicker';
import { useMarketplace } from '../context/MarketplaceContext';
import { apiGetDemands, getRecentSearches, type RecentSearch } from '../lib/api';
import {
  CATEGORY_LABELS,
  CATEGORY_SUBTITLES,
  type DemandItem,
  type PropertyCategory,
} from '../types/property';

const LUSION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CATEGORY_TILES: {
  category: PropertyCategory;
  image: string;
}[] = [
  {
    category: 'homestay',
    image: '/src/assets/images/listing_ravangla_lodge_1797239767353.jpg',
  },
  {
    category: 'workation',
    image: '/src/assets/images/listing_gangtok_workation_1797239766819.jpg',
  },
  {
    category: 'cottage',
    image: '/src/assets/images/listing_pelling_cottage_1797239766716.jpg',
  },
  {
    category: 'commercial',
    image: '/src/assets/images/listing_gangtok_cafe_1797239767170.jpg',
  },
  {
    category: 'residential',
    image: '/src/assets/images/hero_sikkim_homestay_1797239766118.jpg',
  },
];

const POPULAR_CORRIDORS: { label: string; to: string }[] = [
  { label: 'Gangtok (MG Marg)', to: '/explore?cluster=east-sikkim&locality=Gangtok%20(MG%20Marg)' },
  { label: 'Gangtok (Deorali)', to: '/explore?cluster=east-sikkim&locality=Gangtok%20(Deorali)' },
  { label: 'Pelling', to: '/explore?cluster=west-sikkim&locality=Pelling' },
  { label: 'Ravangla', to: '/explore?cluster=south-sikkim&locality=Ravangla' },
  { label: 'Lachung', to: '/explore?cluster=north-sikkim&locality=Lachung' },
];

export function Home() {
  const navigate = useNavigate();
  const { properties, setListSpaceOpen } = useMarketplace();
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const [demands, setDemands] = useState<DemandItem[]>([]);
  const [demandsLoaded, setDemandsLoaded] = useState(false);
  const [demandFormOpen, setDemandFormOpen] = useState(false);

  const loadDemands = () => {
    apiGetDemands('all')
      .then((rows) => setDemands(rows.slice(0, 4)))
      .catch(() => {})
      .finally(() => setDemandsLoaded(true));
  };

  useEffect(() => {
    setRecent(getRecentSearches());
    loadDemands();
  }, []);

  const countsByCategory = useMemo(() => {
    const map: Record<PropertyCategory, number> = {
      homestay: 0,
      workation: 0,
      cottage: 0,
      commercial: 0,
      residential: 0,
    };
    properties.forEach((p) => {
      map[p.category] = (map[p.category] ?? 0) + 1;
    });
    return map;
  }, [properties]);

  return (
    <main className="min-h-screen bg-[#FAFAF7]">
      <ScrollProgressBar />

      {/* 1. Scroll-Driven 2D Monochrome Building Skeleton & Floor-Plan Zoom Hero */}
      <ArchitecturalPlanHero
        listingCount={properties.length}
        onListSpace={() => setListSpaceOpen(true)}
      />

      {/* Elevated 99acres Search Dock anchored cleanly beneath the hero image */}
      <motion.div
        id="search-dock-anchor"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.72, delay: 0.35, ease: LUSION_EASE }}
        className="relative z-20 -mt-5 sm:-mt-9 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8"
      >
        <HeroSearchDock />

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0B1A30]/75 px-0.5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-1 sm:pb-0">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0B1A30] whitespace-nowrap shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[#0088FF]" />
              Popular:
            </span>
            {POPULAR_CORRIDORS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F5F4EE] border border-[#0B1A30]/12 hover:border-[#0088FF] hover:text-[#0088FF] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/explore?amenity=High-Speed%20Fiber%20Wifi"
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0088FF]/10 border border-[#0088FF]/25 text-[#0070D6] hover:bg-[#0088FF] hover:text-white font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Wifi className="w-3 h-3" />
              <span>Fiber Ready</span>
            </Link>
          </div>

          {recent.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#0B1A30]/60">
                <Clock className="w-3.5 h-3.5 text-[#0088FF]" /> Recent:
              </span>
              {recent.slice(0, 2).map((r) => (
                <Link
                  key={r.to}
                  to={r.to}
                  className="underline decoration-[#0B1A30]/25 underline-offset-4 hover:text-[#0088FF]"
                >
                  {r.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Lusion Velocity Corridor Marquee */}
      <SikkimMarqueeTicker />

      {/* 2. Get Started with Sikkim Spaces (Asymmetric Architectural Bento Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-6">
        <ClipReveal>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="font-playwrite text-xs font-normal text-[#0088FF] mb-1">
                Explore by Space Type
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30]">
                Get started with Sikkim spaces
              </h2>
              <p className="text-sm text-[#0B1A30]/70 mt-1">
                Built around Himalayan stays, remote workation floors, and local commerce—click a space to browse.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0088FF] hover:text-[#0B1A30] whitespace-nowrap"
            >
              <span>Browse all</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ClipReveal>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {CATEGORY_TILES.map((tile, idx) => {
            const count = countsByCategory[tile.category] ?? 0;
            const isFeatured = idx < 2;
            return (
              <ClipReveal
                key={tile.category}
                delay={idx * 0.06}
                className={isFeatured ? 'md:col-span-3' : 'md:col-span-2'}
              >
                <Link
                  to={`/explore?category=${tile.category}`}
                  className="group h-full bg-[#FAFAF7] border border-[#0B1A30]/10 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-[#0088FF]/40"
                >
                  <div
                    className={`relative overflow-hidden bg-[#0B1A30] ${
                      isFeatured ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <img
                      src={tile.image}
                      alt={CATEGORY_LABELS[tile.category]}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500 ease-out"
                    />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#0B1A30]/82 backdrop-blur-sm font-mono text-[11px] tabular-nums text-[#FAFAF7]">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 flex items-center justify-between gap-3 flex-1">
                    <div className="min-w-0">
                      <h3 className="font-serif text-base sm:text-lg font-semibold text-[#0B1A30] group-hover:text-[#0088FF] transition-colors leading-snug">
                        {CATEGORY_LABELS[tile.category]}
                      </h3>
                      <p className="text-xs text-[#0B1A30]/65 mt-0.5 truncate">
                        {CATEGORY_SUBTITLES[tile.category]}
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full bg-[#F5F4EE] border border-[#0B1A30]/10 text-[#0B1A30] group-hover:bg-[#0088FF] group-hover:border-[#0088FF] group-hover:text-white inline-flex items-center justify-center shrink-0 transition-colors duration-200"
                    >
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </ClipReveal>
            );
          })}
        </div>
      </section>

      {/* 3. Handpicked Sikkim Collections (Animated Featured Rail) */}
      <ClipReveal>
        <NewListings listings={properties} />
      </ClipReveal>

      {/* 4. Interactive 5-Cluster Sikkim Geography */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ClipReveal>
          <LocationPicker
            selectedCluster="all"
            selectedLocality="all"
            onSelectCluster={(clusterId) => {
              if (clusterId !== 'all') navigate(`/explore?cluster=${clusterId}`);
            }}
            onSelectLocality={(locality, clusterId) => {
              const sp = new URLSearchParams({ cluster: clusterId });
              if (locality !== 'all') sp.set('locality', locality);
              navigate(`/explore?${sp.toString()}`);
            }}
          />
        </ClipReveal>
      </section>

      {/* 5. Demand Board Preview + Community Trust Hospitality */}
      <section className="bg-[#F5F4EE] border-t border-[#0B1A30]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          <div>
            <ClipReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30]">
                    Demand board
                  </h2>
                  <p className="text-sm text-[#0B1A30]/75 mt-1 max-w-2xl">
                    What travellers, remote workers, and residents across Sikkim are looking for right now. Have a matching space? Reply directly on WhatsApp.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <MagneticWrap>
                    <button
                      type="button"
                      onClick={() => setDemandFormOpen(true)}
                      className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0088FF] hover:bg-[#0070D6] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Post what you need
                    </button>
                  </MagneticWrap>
                  <Link
                    to="/demands"
                    className="px-4 py-2.5 text-xs font-semibold text-[#0B1A30] bg-[#FAFAF7] border border-[#0B1A30]/15 hover:border-[#0088FF] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Open full board
                  </Link>
                </div>
              </div>
            </ClipReveal>

            {demands.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {demands.map((d, idx) => (
                  <ClipReveal key={d.id} delay={idx * 0.06}>
                    <DemandCard demand={d} />
                  </ClipReveal>
                ))}
              </div>
            ) : (
              demandsLoaded && (
                <div className="bg-[#FAFAF7] border border-[#0B1A30]/10 rounded-xl p-8 text-center text-sm text-[#0B1A30]/70">
                  No open requests right now—be the first to post what you need in Sikkim.
                </div>
              )
            )}
          </div>

          {/* Community Trust Pillars + Host WhatsApp Onboarding Banner */}
          <div className="pt-8 border-t border-[#0B1A30]/10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <ClipReveal className="lg:col-span-5 space-y-3">
              <p className="font-playwrite text-xs font-normal text-[#0088FF]">
                Rooted in Himalayan Hospitality
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1A30] leading-tight">
                Trustworthy local hosts, clear deposits &amp; zero platform fees.
              </h2>
              <p className="text-sm text-[#0B1A30]/75 leading-relaxed">
                Every stay, workation desk, and retail floor on Azure Squid Properties is vetted with its local custodian. You talk directly on WhatsApp—no middlemen, no hidden booking surcharges.
              </p>
              <div className="pt-1">
                <MagneticWrap>
                  <button
                    type="button"
                    onClick={() => setListSpaceOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>List your Sikkim space via WhatsApp</span>
                  </button>
                </MagneticWrap>
              </div>
            </ClipReveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <ClipReveal delay={0.05}>
                <div className="h-full bg-[#FAFAF7] border border-[#0B1A30]/10 rounded-2xl p-6 space-y-2.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[#0088FF]/30">
                  <div className="flex items-center justify-between">
                    <ShieldCheck className="w-5 h-5 text-[#1E4D3B]" />
                    <span className="font-mono text-xs tabular-nums text-[#0B1A30]/40">01</span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#0B1A30]">
                    Verified Local Host
                  </h3>
                  <p className="text-xs text-[#0B1A30]/70 leading-relaxed">
                    Local identity, Sikkim address, and property custodian credentials verified directly.
                  </p>
                </div>
              </ClipReveal>

              <ClipReveal delay={0.12}>
                <div className="h-full bg-[#FAFAF7] border border-[#0B1A30]/10 rounded-2xl p-6 space-y-2.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[#0088FF]/30">
                  <div className="flex items-center justify-between">
                    <CheckCircle2 className="w-5 h-5 text-[#0088FF]" />
                    <span className="font-mono text-xs tabular-nums text-[#0B1A30]/40">02</span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#0B1A30]">
                    Azure Squid Certified
                  </h3>
                  <p className="text-xs text-[#0B1A30]/70 leading-relaxed">
                    Checked for real fiber speeds, hot-water geyser reliability, and transparent deposits.
                  </p>
                </div>
              </ClipReveal>

              <ClipReveal delay={0.19}>
                <div className="h-full bg-[#FAFAF7] border border-[#0B1A30]/10 rounded-2xl p-6 space-y-2.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[#0088FF]/30">
                  <div className="flex items-center justify-between">
                    <Mountain className="w-5 h-5 text-[#7C4D2B]" />
                    <span className="font-mono text-xs tabular-nums text-[#0B1A30]/40">03</span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#0B1A30]">
                    Community Homestay
                  </h3>
                  <p className="text-xs text-[#0B1A30]/70 leading-relaxed">
                    Direct WhatsApp conversations with family hosts for home-cooked meals and North Sikkim permits.
                  </p>
                </div>
              </ClipReveal>
            </div>
          </div>
        </div>
      </section>

      <DemandForm
        open={demandFormOpen}
        onClose={() => setDemandFormOpen(false)}
        onPosted={loadDemands}
      />
    </main>
  );
}
