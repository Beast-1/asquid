import { useCallback, useEffect, useState } from 'react';
import { DemandCard } from '../components/market/DemandCard';
import { DemandForm } from '../components/market/DemandForm';
import { ClipReveal } from '../components/motion/LusionPrimitives';
import { SeoHead } from '../components/SeoHead';
import { apiGetDemands, apiUpdateDemandStatus, getSessionKey } from '../lib/api';
import {
  SHORT_CATEGORY_LABELS,
  type DemandItem,
  type PropertyCategory,
} from '../types/property';

const TABS: { key: PropertyCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All Requests' },
  { key: 'homestay', label: SHORT_CATEGORY_LABELS.homestay },
  { key: 'workation', label: SHORT_CATEGORY_LABELS.workation },
  { key: 'cottage', label: SHORT_CATEGORY_LABELS.cottage },
  { key: 'pg', label: SHORT_CATEGORY_LABELS.pg },
  { key: 'residential', label: SHORT_CATEGORY_LABELS.residential },
  { key: 'plot', label: SHORT_CATEGORY_LABELS.plot },
  { key: 'commercial', label: SHORT_CATEGORY_LABELS.commercial },
];

export function Demands() {
  const [tab, setTab] = useState<PropertyCategory | 'all'>('all');
  const [items, setItems] = useState<DemandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiGetDemands(tab)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const myKey = getSessionKey();
  const mine = items.filter((d) => d.sessionKey === myKey);

  async function markClosed(id: string, status: 'fulfilled' | 'closed') {
    await apiUpdateDemandStatus(id, status).catch(() => {});
    load();
  }

  return (
    <main className="min-h-screen bg-[#FAFAF7] py-10 pb-20">
      <SeoHead
        title="Sikkim & Darjeeling Property Demand Board | Azure Squid"
        description="Post your stay, PG, flat, or plot requirements in Sikkim and Darjeeling so verified local hosts and owners can respond directly."
        canonicalPath="/demands"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Sikkim & Darjeeling Property Demand Board',
          description: 'Open housing, stay, workation, PG, and land requirements posted by visitors and residents.',
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#1155CC] mb-1.5">
              Sikkim &amp; Darjeeling Community Board
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1A30]">
              Demand board
            </h1>
            <p className="text-sm text-[#334155] mt-1 max-w-2xl">
              Post what kind of room, cottage, workation desk, or cafe space you need—local hosts reply directly via WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            style={{
              backgroundImage:
                'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
            }}
            className="px-5 py-2.5 text-sm font-semibold text-white hover:brightness-105 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            Post what you need
          </button>
        </div>

        {mine.length > 0 && (
          <section className="bg-[#F3F2EC] border border-[#0B1A30]/12 rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-base font-semibold text-[#0B1A30]">
              Your open requirements
            </h2>
            <ul className="divide-y divide-[#0B1A30]/10">
              {mine.map((m) => (
                <li
                  key={m.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <strong className="text-[#0B1A30]">
                      {SHORT_CATEGORY_LABELS[m.category]} in {m.place}
                    </strong>
                    {m.note && (
                      <p className="text-xs text-[#0B1A30]/65 mt-0.5 line-clamp-1">
                        {m.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => markClosed(m.id, 'fulfilled')}
                      className="px-3 py-1.5 text-xs font-semibold text-[#1E4D3B] bg-[#FAFAF7] border border-[#1E4D3B]/30 rounded-lg cursor-pointer"
                    >
                      I found one
                    </button>
                    <button
                      type="button"
                      onClick={() => markClosed(m.id, 'closed')}
                      className="px-3 py-1.5 text-xs font-medium text-[#0B1A30]/70 hover:text-[#0B1A30] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-1 sm:pb-0"
          role="tablist"
          aria-label="Filter requirements by category"
        >
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={`min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                    : 'bg-[#F3F2EC] text-[#0B1A30]/80 border-[#0B1A30]/12 hover:border-[#0088FF]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="h-44 rounded-xl bg-[#F3F2EC] animate-pulse" />
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((d, idx) => (
              <ClipReveal key={d.id} delay={(idx % 3) * 0.05}>
                <DemandCard demand={d} />
              </ClipReveal>
            ))}
          </div>
        ) : (
          <div className="bg-[#F3F2EC] border border-[#E4E6E1] rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#0B1A30]">
              No open requests in this category yet
            </h2>
            <p className="text-sm text-[#334155]">
              Tell local Sikkim hosts what you are looking for and receive direct WhatsApp replies.
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
              }}
              className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer hover:brightness-105 transition-all"
            >
              Post what you need
            </button>
          </div>
        )}
      </div>

      <DemandForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onPosted={load}
      />
    </main>
  );
}
