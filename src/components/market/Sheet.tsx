import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  edge?: 'bottom' | 'right';
  tall?: boolean;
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
  children,
  footer,
  edge = 'bottom',
  tall = false,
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
        className="fixed inset-0 bg-[#0B1A30]/55 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative z-10 bg-[#FAFAF7] text-[#0B1A30] border border-[#0B1A30]/12 shadow-2xl flex flex-col focus:outline-none ${
          isRight
            ? 'w-full max-w-sm h-full'
            : `w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl ${
                tall ? 'h-[90vh] sm:h-auto sm:max-h-[85vh]' : 'max-h-[88vh]'
              }`
        }`}
      >
        {!isRight && (
          <div
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-[#0B1A30]/20 mx-auto mt-2.5 sm:hidden shrink-0"
          />
        )}

        <header className="px-5 py-3.5 sm:py-4 border-b border-[#E4E6E1] flex items-center justify-between gap-4 shrink-0 bg-[#FAFAF7]">
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#0B1A30] truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center text-[#0B1A30]/70 hover:text-[#0B1A30] hover:bg-[#F3F2EC] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className={`flex-1 overflow-y-auto overscroll-contain px-5 py-5 panel-scrollbar ${!footer ? 'pb-safe' : ''}`}>
          {children}
        </div>

        {footer && (
          <footer
            className={`px-5 py-3.5 pb-safe border-t border-[#E4E6E1] shrink-0 ${
              isRight ? 'bg-[#FAFAF7]' : 'bg-[#F3F2EC] sm:rounded-b-2xl'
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
