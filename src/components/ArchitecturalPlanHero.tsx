import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowRight, Building2 } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { MagneticWrap } from './motion/LusionPrimitives';

interface ArchitecturalPlanHeroProps {
  listingCount: number;
  onExploreSpaces?: () => void;
  onBuyOrList?: () => void;
  children?: ReactNode;
}

const TOTAL_FRAMES = 240;
const KEYFRAME_STRIDE = 12;
const INITIAL_BURST_RADIUS = 5;
const WINDOW_RADIUS = 16;
const EVICT_RADIUS = 84;
const SETTLE_EPSILON = 0.0005;

function getFrameUrl(index: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, index));
  return `/assets/hero-frames/frame_${String(clamped + 1).padStart(3, '0')}.webp`;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getFrameIndexForProgress(progress: number, introDone: boolean): number {
  if (introDone) {
    // Allow full reverse scrubbing down to the wireframe sketch (frame 24) when returning to top
    const ratio = Math.min(1, Math.max(0, progress / 0.96));
    return Math.min(TOTAL_FRAMES - 1, Math.round(24 + ratio * (TOTAL_FRAMES - 1 - 24)));
  }
  const buildRatio = Math.min(1, Math.max(0, (progress - 0.03) / 0.92));
  return Math.min(TOTAL_FRAMES - 1, Math.round(buildRatio * (TOTAL_FRAMES - 1)));
}

export function ArchitecturalPlanHero({
  listingCount,
  onExploreSpaces,
  onBuyOrList,
  children,
}: ArchitecturalPlanHeroProps) {
  const { heroIntroCompleted, markHeroIntroCompleted } = useMarketplace();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const foregroundRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const framesRef = useRef<(HTMLImageElement | null)[]>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  );
  const loadingRef = useRef<Set<number>>(new Set());

  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const targetTailRef = useRef(0);
  const currentTailRef = useRef(0);
  const drawnFrameRef = useRef(-1);
  const drawnActualFrameRef = useRef(-1);
  const rafIdRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(0);
  const introDoneRef = useRef(heroIntroCompleted);

  useEffect(() => {
    introDoneRef.current = heroIntroCompleted;
  }, [heroIntroCompleted]);

  const prefersReducedMotion = useReducedMotion();

  const drawFrame = useCallback((targetIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const backingW = Math.round(rect.width * dpr);
    const backingH = Math.round(rect.height * dpr);
    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    const frames = framesRef.current;
    let actualIndex = targetIndex;
    let img = frames[targetIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      img = null;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const before = targetIndex - offset;
        if (before >= 0 && frames[before]?.complete && frames[before]!.naturalWidth > 0) {
          img = frames[before];
          actualIndex = before;
          break;
        }
        const after = targetIndex + offset;
        if (after < TOTAL_FRAMES && frames[after]?.complete && frames[after]!.naturalWidth > 0) {
          img = frames[after];
          actualIndex = after;
          break;
        }
      }
    }
    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, rect.width, rect.height);

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const isMobile = rect.width < 768;

    if (isMobile) {
      const scale = Math.max(rect.width / iw, rect.height / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (rect.width - drawW) * 0.5;
      const dy = (rect.height - drawH) * 0.5;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } else {
      const scale = Math.max((rect.height * 1.16) / ih, (rect.width * 0.48) / iw);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (rect.width - drawW) * 0.5;
      const dy = (rect.height - drawH) * 0.44;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }

    drawnFrameRef.current = targetIndex;
    drawnActualFrameRef.current = actualIndex;
  }, []);

  const applyScrollVisuals = useCallback(
    (progress: number, tailProgress: number) => {
      const canvas = canvasRef.current;
      const grid = gridRef.current;
      const scrim = scrimRef.current;
      const fg = foregroundRef.current;
      const actions = actionsRef.current;

      if (prefersReducedMotion) {
        if (canvas) {
          canvas.style.opacity = '1';
          canvas.style.transform = 'none';
        }
        if (grid) grid.style.opacity = '0.65';
        if (scrim) scrim.style.opacity = '1';
        if (fg) {
          fg.style.opacity = '1';
          fg.style.transform = 'translate3d(0, 0, 0)';
        }
        if (actions) actions.style.pointerEvents = 'auto';
        return;
      }

      const introDone = introDoneRef.current;
      const sceneIn = introDone ? 1 : smoothstep(0.03, 0.16, progress);
      const sceneFadeMid = smoothstep(0.7, 1.0, progress);
      const tailFade = smoothstep(0.0, 1.0, tailProgress);
      const visibilityFactor = Math.max(0.1, 1 - sceneFadeMid * 0.44 - tailFade * 0.46);
      const canvasAlpha = sceneIn * visibilityFactor;

      if (canvas) {
        canvas.style.opacity = canvasAlpha.toFixed(3);
        const tailScale = 1 + tailProgress * 0.04;
        const tailLift = -tailProgress * 28;
        canvas.style.transform =
          tailProgress > 0.001
            ? `translate3d(0, ${tailLift.toFixed(2)}px, 0) scale(${tailScale.toFixed(4)})`
            : 'translate3d(0, 0, 0) scale(1)';
      }
      if (grid) grid.style.opacity = (canvasAlpha * 0.65).toFixed(3);
      if (scrim) scrim.style.opacity = sceneIn.toFixed(3);

      // Headline & CTAs emerge smoothly after brand docks (0.14 -> 0.28),
      // stay visible at top once intro completes, and fade out cleanly (0.50 -> 0.64).
      const fadeIn = introDone ? 1 : smoothstep(0.14, 0.28, progress);
      const fadeOut = smoothstep(0.5, 0.64, progress);
      const opacity = fadeIn * (1 - fadeOut);
      const translateY = (1 - fadeIn) * 20 - fadeOut * 16;

      if (fg) {
        fg.style.opacity = opacity.toFixed(3);
        fg.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
      }
      if (actions) {
        actions.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
      }
    },
    [prefersReducedMotion]
  );

  const loadOneFrame = useCallback(
    (idx: number, cancelledRef: { current: boolean }, priority: 'high' | 'low' = 'low') => {
      if (
        idx < 0 ||
        idx >= TOTAL_FRAMES ||
        framesRef.current[idx] ||
        loadingRef.current.has(idx)
      ) {
        return;
      }
      loadingRef.current.add(idx);
      const img = new Image();
      img.decoding = 'async';
      img.fetchPriority = priority;
      img.src = getFrameUrl(idx);
      img.onload = () => {
        loadingRef.current.delete(idx);
        if (cancelledRef.current) return;
        framesRef.current[idx] = img;
        const activeIdx = getFrameIndexForProgress(
          currentProgressRef.current,
          introDoneRef.current
        );
        const currentDist =
          drawnActualFrameRef.current === -1
            ? Infinity
            : Math.abs(drawnActualFrameRef.current - activeIdx);
        const nextDist = Math.abs(idx - activeIdx);
        if (nextDist < currentDist || idx === activeIdx) {
          drawFrame(activeIdx);
        }
      };
      img.onerror = () => {
        loadingRef.current.delete(idx);
      };
    },
    [drawFrame]
  );

  const ensureWindowFrames = useCallback(
    (centerIdx: number, cancelledRef: { current: boolean }, radius = WINDOW_RADIUS) => {
      // Expand outward from centerIdx so active/nearby frames always request first
      loadOneFrame(centerIdx, cancelledRef, 'high');
      for (let offset = 1; offset <= radius; offset++) {
        if (centerIdx + offset < TOTAL_FRAMES) {
          loadOneFrame(centerIdx + offset, cancelledRef, offset <= 3 ? 'high' : 'low');
        }
        if (centerIdx - offset >= 0) {
          loadOneFrame(centerIdx - offset, cancelledRef, offset <= 3 ? 'high' : 'low');
        }
      }

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (i % KEYFRAME_STRIDE === 0 || i === TOTAL_FRAMES - 1) continue;
        if (Math.abs(i - centerIdx) > EVICT_RADIUS && framesRef.current[i]) {
          framesRef.current[i] = null;
        }
      }
    },
    [loadOneFrame]
  );

  useEffect(() => {
    const cancelledRef = { current: false };

    if (prefersReducedMotion) {
      const finalIdx = TOTAL_FRAMES - 1;
      currentProgressRef.current = 1;
      targetProgressRef.current = 1;
      currentTailRef.current = 0;
      targetTailRef.current = 0;
      ensureWindowFrames(finalIdx, cancelledRef);
      drawFrame(finalIdx);
      applyScrollVisuals(0.5, 0);
      return () => {
        cancelledRef.current = true;
      };
    }

    const computeScrollMetrics = () => {
      const runway = runwayRef.current;
      const wrapper = wrapperRef.current;
      const canvas = canvasRef.current;
      if (!runway) return { progress: 0, tail: 0 };
      const rect = runway.getBoundingClientRect();
      const stickyHeight = canvas?.getBoundingClientRect().height || window.innerHeight;
      const maxScroll = Math.max(1, rect.height - stickyHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / maxScroll));

      let tail = 0;
      if (wrapper && progress >= 1) {
        const wRect = wrapper.getBoundingClientRect();
        const extraScroll = Math.max(1, wRect.height - rect.height);
        const pastRunway = Math.max(0, -rect.top - maxScroll);
        tail = Math.min(1, Math.max(0, pastRunway / extraScroll));
      }
      return { progress, tail };
    };

    const progressToFrame = (progress: number) =>
      getFrameIndexForProgress(progress, introDoneRef.current);

    const tick = (now: number) => {
      if (cancelledRef.current) return;
      const dt = lastTimestampRef.current
        ? Math.min(0.05, Math.max(0.001, (now - lastTimestampRef.current) / 1000))
        : 1 / 60;
      lastTimestampRef.current = now;

      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;

      const targetTail = targetTailRef.current;
      const currentTail = currentTailRef.current;
      const tailDiff = targetTail - currentTail;

      if (Math.abs(diff) < SETTLE_EPSILON && Math.abs(tailDiff) < SETTLE_EPSILON) {
        currentProgressRef.current = target;
        currentTailRef.current = targetTail;
        if (!introDoneRef.current && target >= 0.32) {
          introDoneRef.current = true;
          markHeroIntroCompleted();
        }
        const finalIdx = progressToFrame(target);
        drawFrame(finalIdx);
        applyScrollVisuals(target, targetTail);
        ensureWindowFrames(finalIdx, cancelledRef);
        rafIdRef.current = null;
        lastTimestampRef.current = 0;
        return;
      }

      const alpha = 1 - Math.exp(-10.5 * dt);
      const next = current + diff * alpha;
      const nextTail = currentTail + tailDiff * alpha;
      currentProgressRef.current = next;
      currentTailRef.current = nextTail;

      if (!introDoneRef.current && next >= 0.32) {
        introDoneRef.current = true;
        markHeroIntroCompleted();
      }

      const frameIdx = progressToFrame(next);
      if (frameIdx !== drawnFrameRef.current || drawnActualFrameRef.current !== frameIdx) {
        drawFrame(frameIdx);
        ensureWindowFrames(frameIdx, cancelledRef);
      }
      applyScrollVisuals(next, nextTail);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    let keyframesPrefetched = false;
    const prefetchKeyframes = () => {
      if (keyframesPrefetched || cancelledRef.current) return;
      keyframesPrefetched = true;
      for (let i = 0; i < TOTAL_FRAMES; i += KEYFRAME_STRIDE) {
        loadOneFrame(i, cancelledRef, 'low');
      }
      loadOneFrame(TOTAL_FRAMES - 1, cancelledRef, 'low');
    };

    const wakeLoop = () => {
      prefetchKeyframes();
      const { progress, tail } = computeScrollMetrics();
      targetProgressRef.current = progress;
      targetTailRef.current = tail;
      if (!introDoneRef.current && progress >= 0.32) {
        introDoneRef.current = true;
        markHeroIntroCompleted();
      }
      if (rafIdRef.current === null) {
        lastTimestampRef.current = 0;
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      const { progress, tail } = computeScrollMetrics();
      targetProgressRef.current = progress;
      targetTailRef.current = tail;
      const activeIdx = progressToFrame(currentProgressRef.current);
      drawFrame(activeIdx);
      if (
        Math.abs(targetProgressRef.current - currentProgressRef.current) >= SETTLE_EPSILON ||
        Math.abs(targetTailRef.current - currentTailRef.current) >= SETTLE_EPSILON
      ) {
        wakeLoop();
      }
    };

    const initialMetrics = computeScrollMetrics();
    targetProgressRef.current = initialMetrics.progress;
    currentProgressRef.current = initialMetrics.progress;
    targetTailRef.current = initialMetrics.tail;
    currentTailRef.current = initialMetrics.tail;
    const startIdx = progressToFrame(currentProgressRef.current);
    // Load tight initial burst around playhead; defer remaining keyframes until idle or scroll
    ensureWindowFrames(startIdx, cancelledRef, INITIAL_BURST_RADIUS);
    drawFrame(startIdx);
    applyScrollVisuals(currentProgressRef.current, currentTailRef.current);

    let idleHandle: number | null = null;
    let timerHandle: number | null = null;
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(prefetchKeyframes, { timeout: 1400 });
    } else {
      timerHandle = window.setTimeout(prefetchKeyframes, 900);
    }

    window.addEventListener('scroll', wakeLoop, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    const canvas = canvasRef.current;
    const ro = canvas ? new ResizeObserver(handleResize) : null;
    if (canvas && ro) ro.observe(canvas);

    return () => {
      cancelledRef.current = true;
      if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) {
        window.clearTimeout(timerHandle);
      }
      window.removeEventListener('scroll', wakeLoop);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      ro?.disconnect();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [prefersReducedMotion, drawFrame, applyScrollVisuals, ensureWindowFrames, loadOneFrame, markHeroIntroCompleted]);

  return (
    <div ref={wrapperRef} className="relative bg-[#FAFAF7]">
      {/* Pinned centered architectural backdrop: stays pinned through Hero AND Curated Portfolio */}
      <div
        className={`sticky top-0 w-full overflow-hidden pointer-events-none z-0 bg-[#FAFAF7] ${
          prefersReducedMotion
            ? 'h-[82svh] min-h-[540px] -mb-[82svh]'
            : 'h-[100svh] min-h-[540px] -mb-[100svh]'
        }`}
      >
        {/* Subtle warm archival vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(255, 253, 249, 0.35) 0%, rgba(232, 226, 214, 0.20) 100%)',
          }}
        />

        {/* Delicate #E4E6E1 architectural drafting grid (fades in as scroll begins) */}
        <div
          ref={gridRef}
          aria-hidden="true"
          style={{ opacity: prefersReducedMotion ? 0.85 : 0 }}
          className="absolute inset-0 pointer-events-none"
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(228, 230, 225, 0.9) 1px, transparent 1px), linear-gradient(to bottom, rgba(228, 230, 225, 0.9) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
        </div>

        {/* Tactile archival paper grain */}
        <div
          aria-hidden="true"
          className="vintage-paper-grain absolute inset-0 pointer-events-none opacity-[0.024] mix-blend-multiply"
        />

        {/* Centered high-res architectural animation canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ opacity: prefersReducedMotion ? 1 : 0 }}
          className="absolute inset-0 w-full h-full pointer-events-none select-none mix-blend-multiply will-change-[transform,opacity]"
        />

        {/* Soft off-white edge feathering & headline legibility wash (keeps tower crisp) */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          style={{ opacity: prefersReducedMotion ? 1 : 0 }}
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#FAFAF7]/78 via-[#FAFAF7]/10 via-38% to-[#FAFAF7]/32 lg:bg-[radial-gradient(circle_at_20%_28%,rgba(250,250,247,0.82)_0%,rgba(250,250,247,0.28)_30%,transparent_54%)]"
        />
      </div>

      {/* Scroll-driven Hero Foreground Runway */}
      <section
        ref={runwayRef}
        aria-label="Scroll-driven architectural building reveal"
        className={`relative z-10 text-[#0B1A30] ${
          prefersReducedMotion ? 'min-h-[82svh]' : 'h-[245vh] sm:h-[265vh]'
        }`}
      >
        <div className="sticky top-0 h-[100svh] min-h-[540px] w-full overflow-hidden pointer-events-none">
          {/* Gradually revealed editorial headline & actions (starts hidden at scrollY = 0) */}
          <div
            ref={foregroundRef}
            style={{
              opacity: prefersReducedMotion ? 1 : 0,
              transform: prefersReducedMotion ? 'translate3d(0, 0, 0)' : 'translate3d(0, 24px, 0)',
            }}
            className="relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-20 flex flex-col justify-start pointer-events-none will-change-[opacity,transform]"
          >
            <div
              ref={actionsRef}
              style={{ pointerEvents: prefersReducedMotion ? 'auto' : 'none' }}
              className="max-w-lg space-y-4 sm:space-y-5"
            >
              <p className="font-mono text-[11px] sm:text-xs font-normal uppercase tracking-[0.16em] text-[#1155CC]">
                Azure Squid · Sikkim &amp; Darjeeling
              </p>

              <h1 className="font-display text-[32px] sm:text-5xl lg:text-[56px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#0B1A30] [text-wrap:balance]">
                See inside every space level by level
              </h1>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticWrap>
                  <button
                    type="button"
                    onClick={onExploreSpaces}
                    style={{
                      backgroundImage:
                        'linear-gradient(135deg, #00D4FF 0%, #0088FF 48%, #1254E8 100%)',
                    }}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl hover:brightness-105 active:scale-[0.99] text-white text-sm font-medium tracking-tight transition-all whitespace-nowrap cursor-pointer shadow-[0_14px_30px_-10px_rgba(18,84,232,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
                  >
                    <span>Explore Spaces ({listingCount})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </MagneticWrap>

                <button
                  type="button"
                  onClick={onBuyOrList}
                  className="min-h-[48px] inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7]/85 backdrop-blur-md hover:border-[#0088FF] text-sm font-medium text-[#1155CC] transition-colors whitespace-nowrap cursor-pointer shadow-[0_8px_20px_-10px_rgba(11,26,48,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
                >
                  <Building2 className="w-4 h-4 text-[#0088FF]" />
                  <span>Buy / List Property</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
