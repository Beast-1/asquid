import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Mountain } from 'lucide-react';

interface PhotoCarouselProps {
  urls: string[];
  alt: string;
  to?: string;
  onOpen?: (index: number) => void;
  eager?: boolean;
  aspectClass?: string;
}

export function PhotoCarousel({
  urls,
  alt,
  to,
  onOpen,
  eager = false,
  aspectClass = 'aspect-[4/3]',
}: PhotoCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<Record<number, boolean>>({});

  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  const step = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: (index + dir) * el.clientWidth, behavior: 'smooth' });
  };

  if (urls.length === 0) {
    return (
      <div className={`${aspectClass} bg-[#0B1A30] text-[#FAFAF7]/70 flex flex-col items-center justify-center gap-2`}>
        <Mountain className="w-7 h-7 text-[#00D2FF]" />
        <span className="text-xs">Sikkim Mountain Space</span>
      </div>
    );
  }

  return (
    <div className={`relative group overflow-hidden bg-[#0B1A30] ${aspectClass}`}>
      <div ref={trackRef} onScroll={onScroll} className="az-carousel-track w-full h-full">
        {urls.map((url, i) => {
          const isBroken = broken[i];
          const media = !isBroken ? (
            <img
              src={url}
              alt={i === 0 ? alt : `${alt}, photo ${i + 1}`}
              loading={eager && i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={eager && i === 0 ? 'high' : 'low'}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setBroken((prev) => ({ ...prev, [i]: true }))}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B1A30] to-[#1E4D3B] flex flex-col items-center justify-center p-4 text-center">
              <Mountain className="w-7 h-7 text-[#00D2FF] mb-1.5" />
              <span className="font-serif text-sm text-[#FAFAF7]">{alt}</span>
            </div>
          );

          return (
            <div key={`${url}-${i}`} className="az-carousel-slide w-full h-full">
              {to ? (
                <Link
                  to={to}
                  tabIndex={i === index ? 0 : -1}
                  aria-label={`${alt}, view details`}
                  className="block w-full h-full"
                >
                  {media}
                </Link>
              ) : onOpen ? (
                <button
                  type="button"
                  onClick={() => onOpen(i)}
                  aria-label={`Open photo ${i + 1} of ${urls.length}`}
                  className="block w-full h-full cursor-zoom-in"
                >
                  {media}
                </button>
              ) : (
                media
              )}
            </div>
          );
        })}
      </div>

      {urls.length > 1 && (
        <>
          <span
            aria-hidden="true"
            className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#0B1A30]/80 text-[#FAFAF7] text-[11px] font-mono tabular-nums pointer-events-none"
          >
            {index + 1} / {urls.length}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              step(-1);
            }}
            disabled={index === 0}
            aria-label="Previous photo"
            className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FAFAF7]/90 text-[#0B1A30] items-center justify-center shadow cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              step(1);
            }}
            disabled={index === urls.length - 1}
            aria-label="Next photo"
            className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FAFAF7]/90 text-[#0B1A30] items-center justify-center shadow cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
}
