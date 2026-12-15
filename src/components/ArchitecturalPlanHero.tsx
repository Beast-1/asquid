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
const KEYFRAME_STRIDE = 4;
const WINDOW_RADIUS = 65;
const EVICT_RADIUS = 130;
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
  const effective = introDone ? Math.max(progress, 0.3) : progress;
  const buildRatio = Math.min(1, Math.max(0, (effective - 0.04) / 0.88));
  return Math.min(TOTAL_FRAMES - 1, Math.round(buildRatio * (TOTAL_FRAMES - 1)));
}

export function ArchitecturalPlanHero({
  listingCount,
  onExploreSpaces,
  onBuyOrList,
  children,
}: ArchitecturalPlanHeroProps) {
  const { heroIntroCompleted, markHeroIntroCompleted } = useMarketplace();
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
  const drawnFrameRef = useRef(-1);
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
    let img = frames[targetIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const before = targetIndex - offset;
        if (before >= 0 && frames[before]?.complete && frames[before]!.naturalWidth > 0) {
          img = frames[before];
          break;
        }
        const after = targetIndex + offset;
        if (after < TOTAL_FRAMES && frames[after]?.complete && frames[after]!.naturalWidth > 0) {
          img = frames[after];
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
  }, []);

  const applyScrollVisuals = useCallback(
    (progress: number) => {
      const canvas = canvasRef.current;
      const grid = gridRef.current;
      const scrim = scrimRef.current;
      const fg = foregroundRef.current;
      const actions = actionsRef.current;

      if (prefersReducedMotion) {
        if (canvas) canvas.style.opacity = '1';
        if (grid) grid.style.opacity = '0.65';
        if (scrim) scrim.style.opacity = '1';
        if (fg) {
          fg.style.opacity = '1';
          fg.style.transform = 'translate3d(0, 0, 0)';
        }
        if (actions) actions.style.pointerEvents = 'auto';
        return;
      }

      // First-load: blank #FAFAF7 screen at scrollY = 0; building fades in at 0.04->0.18.
      // Once intro completes, scrolling back to top floors progress at 0.30 so building + hero stay crisp.
      const effectiveProgress = introDoneRef.current ? Math.max(progress, 0.3) : progress;

      const sceneIn = smoothstep(0.04, 0.18, effectiveProgress);
      const sceneFadeTail = smoothstep(0.7, 1.0, effectiveProgress);
      const canvasAlpha = sceneIn * (1 - sceneFadeTail * 0.54);
      if (canvas) canvas.style.opacity = canvasAlpha.toFixed(3);
      if (grid) grid.style.opacity = (canvasAlpha * 0.65).toFixed(3);
      if (scrim) scrim.style.opacity = sceneIn.toFixed(3);

      // Headline & CTAs emerge smoothly after brand docks (0.16 -> 0.30),
      // then fade out cleanly (0.50 -> 0.64) just past halfway before transparent portfolio rises.
      const fadeIn = smoothstep(0.16, 0.3, effectiveProgress);
      const fadeOut = smoothstep(0.5, 0.64, effectiveProgress);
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

  const ensureWindowFrames = useCallback(
    (centerIdx: number, cancelledRef: { current: boolean }) => {
      const loadOne = (idx: number) => {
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
        img.src = getFrameUrl(idx);
        img.onload = () => {
          loadingRef.current.delete(idx);
          if (cancelledRef.current) return;
          framesRef.current[idx] = img;
          const activeIdx = getFrameIndexForProgress(
            currentProgressRef.current,
            introDoneRef.current
          );
          if (Math.abs(idx - activeIdx) <= 2 || drawnFrameRef.current === -1) {
            drawFrame(activeIdx);
          }
        };
        img.onerror = () => {
          loadingRef.current.delete(idx);
        };
      };

      const start = Math.max(0, centerIdx - WINDOW_RADIUS);
      const end = Math.min(TOTAL_FRAMES - 1, centerIdx + WINDOW_RADIUS);
      for (let i = centerIdx; i <= end; i++) loadOne(i);
      for (let i = centerIdx - 1; i >= start; i--) loadOne(i);

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (i % KEYFRAME_STRIDE === 0 || i === TOTAL_FRAMES - 1) continue;
        if (Math.abs(i - centerIdx) > EVICT_RADIUS && framesRef.current[i]) {
          framesRef.current[i] = null;
        }
      }
    },
    [drawFrame]
  );

  useEffect(() => {
    const cancelledRef = { current: false };

    if (prefersReducedMotion) {
      const finalIdx = TOTAL_FRAMES - 1;
      currentProgressRef.current = 1;
      targetProgressRef.current = 1;
      ensureWindowFrames(finalIdx, cancelledRef);
      drawFrame(finalIdx);
      applyScrollVisuals(0.5);
      return () => {
        cancelledRef.current = true;
      };
    }

    const strideIndexes = [0];
    for (let i = KEYFRAME_STRIDE; i < TOTAL_FRAMES; i += KEYFRAME_STRIDE) {
      strideIndexes.push(i);
    }
    strideIndexes.push(TOTAL_FRAMES - 1);

    strideIndexes.forEach((idx) => {
      if (framesRef.current[idx] || loadingRef.current.has(idx)) return;
      loadingRef.current.add(idx);
      const img = new Image();
      img.decoding = 'async';
      img.src = getFrameUrl(idx);
      img.onload = () => {
        loadingRef.current.delete(idx);
        if (cancelledRef.current) return;
        framesRef.current[idx] = img;
        const activeIdx = getFrameIndexForProgress(
          currentProgressRef.current,
          introDoneRef.current
        );
        if (idx === activeIdx || drawnFrameRef.current === -1) {
          drawFrame(activeIdx);
        }
      };
      img.onerror = () => {
        loadingRef.current.delete(idx);
      };
    });

    const computeScrollProgress = () => {
      const runway = runwayRef.current;
      const canvas = canvasRef.current;
      if (!runway) return 0;
      const rect = runway.getBoundingClientRect();
      const stickyHeight = canvas?.getBoundingClientRect().height || window.innerHeight;
      const maxScroll = Math.max(1, rect.height - stickyHeight);
      return Math.min(1, Math.max(0, -rect.top / maxScroll));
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

      if (Math.abs(diff) < SETTLE_EPSILON) {
        currentProgressRef.current = target;
        if (!introDoneRef.current && target >= 0.32) {
          introDoneRef.current = true;
          markHeroIntroCompleted();
        }
        const finalIdx = progressToFrame(target);
        drawFrame(finalIdx);
        applyScrollVisuals(target);
        ensureWindowFrames(finalIdx, cancelledRef);
        rafIdRef.current = null;
        lastTimestampRef.current = 0;
        return;
      }

      const alpha = 1 - Math.exp(-10.5 * dt);
      const next = current + diff * alpha;
      currentProgressRef.current = next;

      if (!introDoneRef.current && next >= 0.32) {
        introDoneRef.current = true;
        markHeroIntroCompleted();
      }

      const frameIdx = progressToFrame(next);
      if (frameIdx !== drawnFrameRef.current) {
        drawFrame(frameIdx);
        ensureWindowFrames(frameIdx, cancelledRef);
      }
      applyScrollVisuals(next);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      const nextProgress = computeScrollProgress();
      targetProgressRef.current = nextProgress;
      if (!introDoneRef.current && nextProgress >= 0.32) {
        introDoneRef.current = true;
        markHeroIntroCompleted();
      }
      if (rafIdRef.current === null) {
        lastTimestampRef.current = 0;
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      targetProgressRef.current = computeScrollProgress();
      const activeIdx = progressToFrame(currentProgressRef.current);
      drawFrame(activeIdx);
      if (Math.abs(targetProgressRef.current - currentProgressRef.current) >= SETTLE_EPSILON) {
        wakeLoop();
      }
    };

    targetProgressRef.current = computeScrollProgress();
    currentProgressRef.current = targetProgressRef.current;
    const startIdx = progressToFrame(currentProgressRef.current);
    ensureWindowFrames(startIdx, cancelledRef);
    drawFrame(startIdx);
    applyScrollVisuals(currentProgressRef.current);

    window.addEventListener('scroll', wakeLoop, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    const canvas = canvasRef.current;
    const ro = canvas ? new ResizeObserver(handleResize) : null;
    if (canvas && ro) ro.observe(canvas);

    return () => {
      cancelledRef.current = true;
      window.removeEventListener('scroll', wakeLoop);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      ro?.disconnect();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [prefersReducedMotion, drawFrame, applyScrollVisuals, ensureWindowFrames, markHeroIntroCompleted]);

  return (
    <div className="relative bg-[#FAFAF7]">
      {/* Pinned centered architectural backdrop: stays stuck through Hero AND Curated Portfolio */}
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
          className="absolute inset-0 w-full h-full pointer-events-none select-none mix-blend-multiply"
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
