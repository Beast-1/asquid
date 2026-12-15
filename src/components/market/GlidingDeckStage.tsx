import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface GlidingDeckStageProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string;
  renderCard: (item: T, index: number) => ReactNode;
  renderHeader: (controls: ReactNode) => ReactNode;
  renderAboveDeck?: ReactNode;
  splitAside?: ReactNode;
  mode?: 'slide' | 'flip';
  visibleDesktop?: number;
  visibleTablet?: number;
  stepVh?: number;
  deckMinHeightClass?: string;
  sectionClassName?: string;
  ariaLabelledBy?: string;
  resetKey?: string | number;
  cardAriaNoun?: string;
}

const SETTLE_EPSILON = 0.0005;
const SPRING_RATE = 7.8;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Reusable pinned scroll-driven gliding stage.
 * Keeps headers, filters, and section framing calmly anchored while vertical scroll
 * glides cards across via a damped spring with intro/outro opacity, scale, and drift fades.
 */
export function GlidingDeckStage<T>({
  items,
  getKey,
  renderCard,
  renderHeader,
  renderAboveDeck,
  splitAside,
  mode = 'slide',
  visibleDesktop = 3,
  visibleTablet = 2,
  stepVh = 32,
  deckMinHeightClass = 'min-h-[380px] sm:min-h-[400px]',
  sectionClassName = 'bg-[#FAFAF7]',
  ariaLabelledBy,
  resetKey = 'default',
  cardAriaNoun = 'card',
}: GlidingDeckStageProps<T>) {
  const [activeDisplayIdx, setActiveDisplayIdx] = useState(0);
  const [deckHeight, setDeckHeight] = useState<number>(0);
  const [stageHeight, setStageHeight] = useState<number>(640);
  const [layoutMetrics, setLayoutMetrics] = useState(() => ({
    visibleCount: visibleDesktop,
    cardWidth: 360,
    gap: 24,
  }));

  const prefersReducedMotion = useReducedMotion();
  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cardSlotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const targetStepRef = useRef(0);
  const currentStepRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  const effectiveDesktop = mode === 'flip' ? 1 : visibleDesktop;
  const effectiveTablet = mode === 'flip' ? 1 : visibleTablet;
  const count = items.length;
  const maxStep = Math.max(0, count - layoutMetrics.visibleCount);
  const isGlidingActive = !prefersReducedMotion && maxStep > 0;

  const measureStage = useCallback(() => {
    const vp = viewportRef.current;
    const width = vp ? vp.clientWidth : window.innerWidth - 32;
    const vw = window.innerWidth;

    let visibleCount = effectiveDesktop;
    let gap = 24;
    if (vw < 768) {
      visibleCount = 1;
      gap = 16;
    } else if (vw < 1024) {
      visibleCount = effectiveTablet;
      gap = 20;
    }

    const effectiveVisible = Math.min(visibleCount, Math.max(1, count));
    const cardWidth =
      mode === 'flip'
        ? width
        : visibleCount === 1
        ? Math.min(380, Math.max(260, width))
        : Math.max(240, (width - gap * (effectiveVisible - 1)) / effectiveVisible);

    setLayoutMetrics((prev) =>
      prev.visibleCount === visibleCount &&
      Math.abs(prev.cardWidth - cardWidth) < 1 &&
      prev.gap === gap
        ? prev
        : { visibleCount, cardWidth, gap }
    );

    requestAnimationFrame(() => {
      let maxCardH = 0;
      for (let i = 0; i < count; i++) {
        const slot = cardSlotRefs.current[i];
        if (slot) {
          maxCardH = Math.max(maxCardH, slot.offsetHeight);
        }
      }
      if (maxCardH > 0) {
        setDeckHeight((prev) => (Math.abs(prev - maxCardH) < 2 ? prev : maxCardH));
      }
      const st = stageRef.current;
      if (st) {
        const sh = st.offsetHeight;
        if (sh > 0) {
          setStageHeight((prev) => (Math.abs(prev - sh) < 2 ? prev : sh));
        }
      }
    });
  }, [count, effectiveDesktop, effectiveTablet, mode]);

  useLayoutEffect(() => {
    measureStage();
    const ro = new ResizeObserver(measureStage);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measureStage, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureStage);
    };
  }, [measureStage]);

  const renderCardsAtStep = useCallback(
    (stepPos: number) => {
      const { visibleCount, cardWidth, gap } = layoutMetrics;
      const stride = cardWidth + gap;

      const rounded = clamp(Math.round(stepPos), 0, Math.max(0, count - 1));
      setActiveDisplayIdx((prev) => (prev === rounded ? prev : rounded));

      for (let i = 0; i < count; i++) {
        const el = cardSlotRefs.current[i];
        if (!el) continue;

        const rel = i - stepPos;

        if (mode === 'flip') {
          // Physical 3D card flip in place: outgoing turns 0 -> -88deg while incoming opens +88deg -> 0deg
          const dist = Math.abs(rel);
          if (dist >= 1) {
            el.style.opacity = '0';
            el.style.transform = `perspective(1200px) rotateY(${rel < 0 ? -88 : 88}deg) scale(0.95)`;
            el.style.zIndex = '0';
            el.style.pointerEvents = 'none';
            continue;
          }

          const angle = rel * 90;
          const opacity = 1 - smoothstep(0.12, 0.5, dist);
          const scale = 1 - 0.045 * smoothstep(0, 0.5, dist);

          el.style.opacity = opacity.toFixed(3);
          el.style.transform = `perspective(1200px) rotateY(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          el.style.zIndex = dist < 0.5 ? '20' : '10';
          el.style.pointerEvents = dist < 0.35 ? 'auto' : 'none';
          continue;
        }

        const tx = rel * stride;

        let opacity = 1;
        let scale = 1;
        let driftY = 0;

        if (rel < 0) {
          const outT = smoothstep(0, 0.88, -rel);
          opacity = 1 - outT;
          scale = 1 - 0.065 * outT;
          driftY = -20 * outT;
        } else if (rel > visibleCount - 1) {
          const inT = smoothstep(0, 0.88, rel - (visibleCount - 1));
          opacity = 1 - inT;
          scale = 1 - 0.065 * inT;
          driftY = 24 * inT;
        }

        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
      }
    },
    [count, layoutMetrics, mode]
  );

  // Smoothly reset step when filter key changes, and anchor user at start of deck if already inside runway
  useEffect(() => {
    targetStepRef.current = 0;
    currentStepRef.current = 0;
    setActiveDisplayIdx(0);
    if (isGlidingActive) {
      renderCardsAtStep(0);
    }
    const runway = runwayRef.current;
    if (runway && resetKey !== 'default') {
      const top = runway.getBoundingClientRect().top;
      if (top < -40) {
        window.scrollTo({
          top: top + window.scrollY,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      }
    }
  }, [resetKey, isGlidingActive, renderCardsAtStep, prefersReducedMotion]);

  useEffect(() => {
    if (!isGlidingActive) {
      for (let i = 0; i < count; i++) {
        const el = cardSlotRefs.current[i];
        if (!el) continue;
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.pointerEvents = 'auto';
      }
      return;
    }

    let cancelled = false;

    const computeScrollStep = () => {
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (!runway) return 0;
      const rect = runway.getBoundingClientRect();
      const stageHeight = stage?.getBoundingClientRect().height || window.innerHeight;
      const maxScroll = Math.max(1, rect.height - stageHeight);
      const progress = clamp(-rect.top / maxScroll, 0, 1);
      return progress * maxStep;
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = lastTimeRef.current
        ? Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000))
        : 1 / 60;
      lastTimeRef.current = now;

      const target = targetStepRef.current;
      const current = currentStepRef.current;
      const diff = target - current;

      if (Math.abs(diff) < SETTLE_EPSILON) {
        currentStepRef.current = target;
        renderCardsAtStep(target);
        rafIdRef.current = null;
        lastTimeRef.current = 0;
        return;
      }

      const alpha = 1 - Math.exp(-SPRING_RATE * dt);
      const next = current + diff * alpha;
      currentStepRef.current = next;
      renderCardsAtStep(next);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      targetStepRef.current = computeScrollStep();
      if (rafIdRef.current === null) {
        lastTimeRef.current = 0;
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const initial = computeScrollStep();
    targetStepRef.current = initial;
    currentStepRef.current = initial;
    renderCardsAtStep(initial);

    window.addEventListener('scroll', wakeLoop, { passive: true });
    window.addEventListener('resize', wakeLoop, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', wakeLoop);
      window.removeEventListener('resize', wakeLoop);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isGlidingActive, count, maxStep, renderCardsAtStep]);

  const scrollToStep = useCallback(
    (nextStep: number) => {
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (!runway || maxStep <= 0) return;
      const clampedStep = clamp(nextStep, 0, maxStep);
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const stageHeight = stage?.getBoundingClientRect().height || window.innerHeight;
      const maxScroll = Math.max(1, runway.getBoundingClientRect().height - stageHeight);
      const targetY = runwayTop + (clampedStep / maxStep) * maxScroll;
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    },
    [maxStep, prefersReducedMotion]
  );

  const controls = isGlidingActive ? (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => scrollToStep(activeDisplayIdx - 1)}
        disabled={activeDisplayIdx <= 0}
        aria-label={`Previous ${cardAriaNoun}`}
        className="w-9 h-9 rounded-full border border-[#E4E6E1] bg-[#FAFAF7]/90 text-[#0B1A30] hover:border-[#0088FF] disabled:opacity-35 inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => scrollToStep(activeDisplayIdx + 1)}
        disabled={activeDisplayIdx >= maxStep}
        aria-label={`Next ${cardAriaNoun}`}
        className="w-9 h-9 rounded-full border border-[#E4E6E1] bg-[#FAFAF7]/90 text-[#0B1A30] hover:border-[#0088FF] disabled:opacity-35 inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  const runwayStyle = isGlidingActive
    ? { height: `calc(${Math.max(stageHeight, 560)}px + ${maxStep * stepVh}vh)` }
    : undefined;

  const deckMarkup = isGlidingActive ? (
    <div
      ref={viewportRef}
      className={`relative w-full ${splitAside && mode === 'slide' ? 'overflow-x-clip' : ''}`}
    >
      <motion.div
        key={String(resetKey)}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={deckHeight > 0 ? { minHeight: `${deckHeight}px` } : undefined}
        className={`relative w-full ${deckMinHeightClass}`}
      >
        {items.map((item, idx) => (
          <div
            key={getKey(item, idx)}
            ref={(el) => {
              cardSlotRefs.current[idx] = el;
            }}
            style={
              mode === 'flip'
                ? { width: '100%', backfaceVisibility: 'hidden' }
                : { width: `${layoutMetrics.cardWidth}px` }
            }
            className="absolute top-0 left-0 will-change-[transform,opacity]"
          >
            {renderCard(item, idx)}
          </div>
        ))}
      </motion.div>
    </div>
  ) : (
    <div
      ref={viewportRef}
      className={`grid grid-cols-1 md:grid-cols-2 ${
        effectiveDesktop === 1
          ? 'lg:grid-cols-1'
          : effectiveDesktop === 2
          ? 'lg:grid-cols-2'
          : 'lg:grid-cols-3'
      } gap-5 sm:gap-6`}
    >
      {items.map((item, idx) => (
        <div key={getKey(item, idx)}>{renderCard(item, idx)}</div>
      ))}
    </div>
  );

  return (
    <section
      ref={runwayRef}
      aria-labelledby={ariaLabelledBy}
      style={runwayStyle}
      className={`relative ${sectionClassName}`}
    >
      <div
        ref={stageRef}
        className={
          isGlidingActive
            ? 'sticky top-0 min-h-[100svh] flex flex-col justify-center pt-[84px] sm:pt-[92px] pb-12 sm:pb-16 overflow-x-clip'
            : 'py-14 sm:py-20'
        }
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 'some' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {splitAside ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              <div className="lg:col-span-5 space-y-3">
                {splitAside}
                {controls && <div className="pt-1">{controls}</div>}
              </div>
              <div className="lg:col-span-7">{deckMarkup}</div>
            </div>
          ) : (
            <>
              {renderHeader(controls)}
              {renderAboveDeck}
              {deckMarkup}
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}
