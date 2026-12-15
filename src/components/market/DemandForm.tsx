import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Sheet } from './Sheet';
import { apiCreateDemand } from '../../lib/api';
import { SIKKIM_CLUSTERS } from '../../data/sikkimLocations';
import {
  CATEGORY_SUBTITLES,
  SHORT_CATEGORY_LABELS,
  type PropertyCategory,
  type RateCadence,
  type SikkimClusterId,
} from '../../types/property';

const CATEGORIES: PropertyCategory[] = [
  'homestay',
  'workation',
  'cottage',
  'pg',
  'residential',
  'plot',
  'commercial',
];

interface DemandFormProps {
  open: boolean;
  onClose: () => void;
  onPosted: () => void;
}

export function DemandForm({ open, onClose, onPosted }: DemandFormProps) {
  const [posterName, setPosterName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('workation');
  const [clusterId, setClusterId] = useState<SikkimClusterId>('east-sikkim');
  const [place, setPlace] = useState('Gangtok (Deorali)');
  const [cadence, setCadence] = useState<RateCadence>('month');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [bedrooms, setBedrooms] = useState('1');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const selectedCluster =
    SIKKIM_CLUSTERS.find((c) => c.id === clusterId) ?? SIKKIM_CLUSTERS[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (posterName.trim().length < 2) {
      setError('Please enter your first name.');
      return;
    }
    if (whatsappNumber.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit WhatsApp number so Sikkim hosts can reach you.');
      return;
    }
    const lo = minBudget ? Number(minBudget) : null;
    const hi = maxBudget ? Number(maxBudget) : null;
    if (lo != null && hi != null && lo > hi) {
      setError('Minimum budget cannot exceed maximum budget.');
      return;
    }

    setBusy(true);
    try {
      await apiCreateDemand({
        posterName: posterName.trim(),
        whatsappNumber: whatsappNumber.trim(),
        category,
        clusterId,
        place: place.trim(),
        minBudget: lo,
        maxBudget: hi,
        cadence,
        bedrooms: category === 'commercial' || !bedrooms ? null : Number(bedrooms),
        note: note.trim(),
      });
      setDone(true);
      onPosted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post your requirement.');
    } finally {
      setBusy(false);
    }
  }

  function resetAndClose() {
    setDone(false);
    setError('');
    onClose();
  }

  return (
    <Sheet open={open} onClose={resetAndClose} title="Post what you need in Sikkim" tall>
      {done ? (
        <div className="p-5 rounded-xl bg-[#F3F2EC] border border-[#1E4D3B]/25 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#1E4D3B] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0B1A30]">
                Your requirement is live on the Demand Board
              </h3>
              <p className="text-xs text-[#0B1A30]/75 mt-1 leading-relaxed">
                Verified Sikkim hosts in {place} can now view your request and message you directly on WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1A30] hover:bg-[#0088FF] rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs text-[#0B1A30]/70 leading-relaxed">
            Tell local hosts across Sikkim &amp; Darjeeling what kind of home, workation desk, or cafe space you need. Hosts reply directly on WhatsApp.
          </p>

          <div>
            <span className="block text-xs font-semibold text-[#0B1A30]/80 mb-2">
              Property Category
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#0B1A30] text-[#FAFAF7] border-[#0B1A30]'
                      : 'bg-[#F3F2EC] text-[#0B1A30] border-[#0B1A30]/12 hover:border-[#0088FF]'
                  }`}
                >
                  <div className="text-xs font-semibold">{SHORT_CATEGORY_LABELS[cat]}</div>
                  <div
                    className={`text-[11px] ${
                      category === cat ? 'text-[#00D2FF]' : 'text-[#0B1A30]/60'
                    }`}
                  >
                    {CATEGORY_SUBTITLES[cat]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="dm-region"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Sikkim Region
              </label>
              <select
                id="dm-region"
                value={clusterId}
                onChange={(e) => {
                  const nextId = e.target.value as SikkimClusterId;
                  setClusterId(nextId);
                  const cl = SIKKIM_CLUSTERS.find((c) => c.id === nextId);
                  if (cl) setPlace(cl.localities[0]);
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              >
                {SIKKIM_CLUSTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dm-place"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Locality *
              </label>
              <input
                id="dm-place"
                list="sikkim-demand-localities"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                required
                placeholder="e.g., Pelling or Gangtok (Deorali)"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
              <datalist id="sikkim-demand-localities">
                {selectedCluster.localities.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="dm-name"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Your Name *
              </label>
              <input
                id="dm-name"
                type="text"
                required
                value={posterName}
                onChange={(e) => setPosterName(e.target.value)}
                placeholder="e.g., Aditi Gurung"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
            </div>

            <div>
              <label
                htmlFor="dm-wa"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                WhatsApp Number *
              </label>
              <input
                id="dm-wa"
                type="tel"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="e.g., 9832012345"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg focus:outline-none focus:border-[#0088FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="dm-cadence"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Rate Basis
              </label>
              <select
                id="dm-cadence"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as RateCadence)}
                className="w-full px-3 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              >
                <option value="month">Per Month</option>
                <option value="night">Per Night</option>
                <option value="sale">Total Purchase</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="dm-min"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Min Budget (₹)
              </label>
              <input
                id="dm-min"
                type="number"
                min={0}
                value={minBudget}
                onChange={(e) => setMinBudget(e.target.value)}
                placeholder="Any"
                className="w-full px-3 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              />
            </div>
            <div>
              <label
                htmlFor="dm-max"
                className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
              >
                Max Budget (₹)
              </label>
              <input
                id="dm-max"
                type="number"
                min={0}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="Any"
                className="w-full px-3 py-2.5 text-sm bg-[#F3F2EC] border border-[#0B1A30]/15 rounded-lg"
              />
            </div>
          </div>

          {category !== 'commercial' && (
            <div>
              <span className="block text-xs font-semibold text-[#0B1A30]/80 mb-1.5">
                Bedrooms Needed
              </span>
              <div className="flex flex-wrap gap-2">
                {['', '1', '2', '3'].map((b) => (
                  <button
                    key={b || 'any'}
                    type="button"
                    onClick={() => setBedrooms(b)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      bedrooms === b
                        ? 'bg-[#0B1A30] text-white border-[#0B1A30]'
                        : 'bg-[#F3F2EC] text-[#0B1A30]/80 border-[#0B1A30]/15'
                    }`}
                  >
                    {b === '' ? 'Any' : b === '3' ? '3+ rooms' : `${b} room${b === '1' ? '' : 's'}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="dm-note"
              className="block text-xs font-semibold text-[#0B1A30]/80 mb-1"
            >
              Requirements &amp; Move-in Notes
            </label>
            <textarea
              id="dm-note"
              rows={3}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Need 100 Mbps fiber, inverter backup, morning sun, or home-cooked dinner"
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
            className="w-full py-3 text-sm font-semibold text-white bg-[#0088FF] hover:bg-[#0070D6] rounded-lg transition-colors cursor-pointer"
          >
            {busy ? 'Posting to Cloudflare D1...' : 'Post Requirement to Demand Board'}
          </button>
        </form>
      )}
    </Sheet>
  );
}
