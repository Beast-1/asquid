import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleContent?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  edge?: 'bottom' | 'right';
  tall?: boolean;
  translucent?: boolean;
}

let openSheetsCount = 0;

/**
 * Accessible Rentire-style overlay primitive:
 * Bottom sheet on mobile, centered dialog on wider screens, or right-edge drawer.
 */
export function Sheet({
  open,
  onClose,
  title,
  titleContent,
  children,
  footer,
  edge = 'bottom',
  tall = false,
  translucent = false,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    openSheetsCount += 1;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openSheetsCount = Math.max(0, openSheetsCount - 1);
      if (openSheetsCount === 0) document.body.style.overflow = '';
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) return null;

  const isRight = edge === 'right';

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex ${
        isRight
          ? 'justify-end items-stretch'
          : 'items-end sm:items-center justify-center sm:p-4'
      }`}
    >
      <div
        className={`fixed inset-0 transition-opacity ${
          translucent
            ? 'bg-[#0B1A30]/20 backdrop-blur-[4px]'
            : 'bg-[#0B1A30]/55 backdrop-blur-[2px]'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative z-10 text-[#0B1A30] flex flex-col focus:outline-none ${
          translucent
            ? 'bg-gradient-to-b from-white/72 via-[#FAFAF7]/56 to-[#F3F2EC]/65 backdrop-blur-2xl backdrop-saturate-150 border-l border-white/65 shadow-[-24px_0_64px_-16px_rgba(11,26,48,0.24),inset_1px_0_0_rgba(255,255,255,0.75)]'
            : 'bg-[#FAFAF7] border border-[#0B1A30]/12 shadow-2xl'
        } ${
          isRight
            ? 'w-full max-w-sm h-full'
            : `w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl ${
                tall ? 'h-[90vh] sm:h-auto sm:max-h-[85vh]' : 'max-h-[88vh]'
              }`
        }`}
      >
        {translucent && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 88% 8%, rgba(0, 212, 255, 0.10) 0%, rgba(0, 136, 255, 0.04) 36%, transparent 68%)',
            }}
          />
        )}

        {!isRight && (
          <div
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-[#0B1A30]/20 mx-auto mt-2.5 sm:hidden shrink-0"
          />
        )}

        <header
          className={`relative z-10 px-5 py-3.5 sm:py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
            translucent
              ? 'bg-white/25 border-[#0B1A30]/10 shadow-[inset_0_-1px_0_rgba(255,255,255,0.45)]'
              : 'bg-[#FAFAF7] border-[#E4E6E1]'
          }`}
        >
          <h2
            className={
              titleContent
                ? 'flex items-center min-w-0'
                : 'font-serif text-lg sm:text-xl font-semibold text-[#0B1A30] truncate'
            }
          >
            {titleContent ?? title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className={`w-11 h-11 rounded-full inline-flex items-center justify-center text-[#0B1A30]/75 hover:text-[#0B1A30] transition-colors cursor-pointer shrink-0 ${
              translucent
                ? 'bg-white/45 border border-white/60 hover:bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                : 'hover:bg-[#0B1A30]/6'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className={`relative z-10 flex-1 overflow-y-auto overscroll-contain px-5 py-5 panel-scrollbar ${!footer ? 'pb-safe' : ''}`}>
          {children}
        </div>

        {footer && (
          <footer
            className={`relative z-10 px-5 py-3.5 pb-safe border-t shrink-0 ${
              translucent
                ? 'bg-white/25 border-[#0B1A30]/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]'
                : isRight
                ? 'bg-[#FAFAF7] border-[#E4E6E1]'
                : 'bg-[#F3F2EC] border-[#E4E6E1] sm:rounded-b-2xl'
            }`}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}
