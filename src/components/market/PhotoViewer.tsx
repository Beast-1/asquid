import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface PhotoViewerProps {
  urls: string[];
  start: number;
  alt: string;
  onClose: () => void;
}

export function PhotoViewer({ urls, start, alt, onClose }: PhotoViewerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  const step = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.min(
      urls.length - 1,
      Math.max(0, Math.round(el.scrollLeft / el.clientWidth) + dir)
    );
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = trackRef.current;
    if (el) el.scrollTo({ left: start * el.clientWidth });
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photos of ${alt}`}
      className="fixed inset-0 z-50 bg-[#06101E]/95 text-[#FAFAF7] flex flex-col"
    >
      <div className="px-5 py-4 flex items-center justify-between border-b border-[#FAFAF7]/10">
        <span className="font-mono text-xs tabular-nums text-[#FAFAF7]/80">
          {index + 1} of {urls.length} · {alt}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photos"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-[#FAFAF7]/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const target = e.currentTarget;
            if (target.clientWidth > 0) {
              setIndex(Math.round(target.scrollLeft / target.clientWidth));
            }
          }}
          className="az-carousel-track w-full h-full"
        >
          {urls.map((url, i) => (
            <div
              key={`${url}-${i}`}
              className="az-carousel-slide w-full h-full flex items-center justify-center p-4 sm:p-10"
            >
              <img
                src={url}
                alt={`${alt}, photo ${i + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain rounded-lg"
              />
            </div>
          ))}
        </div>

        {urls.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="hidden sm:inline-flex absolute left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B1A30]/80 border border-[#FAFAF7]/20 items-center justify-center hover:bg-[#0088FF] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="hidden sm:inline-flex absolute right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B1A30]/80 border border-[#FAFAF7]/20 items-center justify-center hover:bg-[#0088FF] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
