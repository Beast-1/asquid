import React from 'react';
import { Compass, Info, MapPin, Mountain } from 'lucide-react';
import { SIKKIM_CLUSTERS } from '../data/sikkimLocations';
import { SikkimClusterId } from '../types/property';

interface LocationPickerProps {
  selectedCluster: SikkimClusterId | 'all';
  selectedLocality: string;
  onSelectCluster: (clusterId: SikkimClusterId | 'all') => void;
  onSelectLocality: (locality: string, clusterId: SikkimClusterId) => void;
  compact?: boolean;
}

export function LocationPicker({
  selectedCluster,
  selectedLocality,
  onSelectCluster,
  onSelectLocality,
  compact = false,
}: LocationPickerProps) {
  const activeClusterObj =
    selectedCluster === 'all'
      ? null
      : SIKKIM_CLUSTERS.find((c) => c.id === selectedCluster) ?? null;

  return (
    <section
      aria-label="Sikkim and Darjeeling Geographic Clusters"
      className="bg-[#F3F2EC] border border-[#0B1A30]/10 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#0088FF] mb-1">
            Sikkim &amp; Darjeeling Corridors
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1A30]">
            Choose your mountain valley or transit hub
          </h2>
        </div>
        {selectedCluster !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCluster('all')}
            className="self-start sm:self-auto text-xs font-semibold text-[#0088FF] hover:text-[#0B1A30] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Show all 5 regions
          </button>
        )}
      </div>

      {/* 5 Sikkim Clusters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SIKKIM_CLUSTERS.map((cluster) => {
          const isSelected = selectedCluster === cluster.id;
          return (
            <button
              key={cluster.id}
              type="button"
              onClick={() => onSelectCluster(isSelected ? 'all' : cluster.id)}
              className={`text-left p-4 rounded-lg border transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] ${
                isSelected
                  ? 'bg-[#0B1A30] text-[#FAFAF7] border-[#0B1A30]'
                  : 'bg-[#FAFAF7] text-[#0B1A30] border-[#0B1A30]/10 hover:border-[#0088FF]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-semibold text-sm whitespace-nowrap">
                  {cluster.name}
                </span>
                <Mountain
                  className={`w-4 h-4 shrink-0 ${
                    isSelected ? 'text-[#00D2FF]' : 'text-[#0B1A30]/45'
                  }`}
                />
              </div>
              <p
                className={`text-xs leading-relaxed line-clamp-2 ${
                  isSelected ? 'text-[#FAFAF7]/80' : 'text-[#0B1A30]/65'
                }`}
              >
                {cluster.localities.slice(0, 3).join(' · ')}
                {cluster.localities.length > 3 ? ` +${cluster.localities.length - 3}` : ''}
              </p>
              <div
                className={`mt-2.5 pt-2 border-t text-[11px] font-mono tabular-nums flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'border-[#FAFAF7]/15 text-[#00D2FF]'
                    : 'border-[#0B1A30]/10 text-[#0B1A30]/55'
                }`}
              >
                <span>{cluster.elevationRange}</span>
                {cluster.permitRequired && (
                  <span className="font-sans font-medium">Permit req.</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded Sub-localities & Permit Note when a Cluster is active or in full view */}
      {activeClusterObj ? (
        <div className="mt-5 pt-5 border-t border-[#0B1A30]/10 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[#0B1A30]">
                {activeClusterObj.name} localities
              </div>
              <p className="text-xs text-[#0B1A30]/70">
                {activeClusterObj.tagline} · {activeClusterObj.transitGateway}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectLocality('all', activeClusterObj.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedLocality === 'all'
                  ? 'bg-[#0088FF] text-white'
                  : 'bg-[#FAFAF7] text-[#0B1A30]/80 border border-[#0B1A30]/15 hover:border-[#0088FF]'
              }`}
            >
              All {activeClusterObj.name}
            </button>
            {activeClusterObj.localities.map((loc) => {
              const activeLoc = selectedLocality === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onSelectLocality(activeLoc ? 'all' : loc, activeClusterObj.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeLoc
                      ? 'bg-[#0088FF] text-white'
                      : 'bg-[#FAFAF7] text-[#0B1A30]/80 border border-[#0B1A30]/15 hover:border-[#0088FF]'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{loc}</span>
                </button>
              );
            })}
          </div>

          {activeClusterObj.permitRequired && activeClusterObj.permitSummary && (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-[#0B1A30]/5 border border-[#0B1A30]/15 text-xs text-[#0B1A30]/85 leading-relaxed">
              <Info className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#0B1A30]">
                  North Sikkim Inner Line / Protected Area Permit Note:{' '}
                </span>
                {activeClusterObj.permitSummary}
              </div>
            </div>
          )}
        </div>
      ) : (
        !compact && (
          <div className="mt-4 pt-4 border-t border-[#0B1A30]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0B1A30]/65">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#0088FF]" />
              Select any region above to filter specific localities like Gangtok MG Marg, Deorali, Tadong, Pelling, Ravangla, Lachung, or Kalimpong.
            </span>
            <span className="font-mono tabular-nums text-[#0B1A30]/55">
              5 Regions · 22 Localities
            </span>
          </div>
        )
      )}
    </section>
  );
}
