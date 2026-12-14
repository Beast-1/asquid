import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MessageCircle, Pause, Play } from 'lucide-react';
import { MaskedHeadline, MagneticWrap } from './motion/LusionPrimitives';

interface ArchitecturalPlanHeroProps {
  listingCount: number;
  onListSpace: () => void;
}

const VIDEO_SRC = '/assets/aistudio/gemini_generated_video_89cb27a7_d8979491.mp4';

const PLAN_STAGES = [
  {
    title: '01 · Structural Wireframe',
    subtitle: 'Cantilevered axes & elevation grid drafting level by level',
  },
  {
    title: '02 · Terraced Envelope & Greenery',
    subtitle: 'Glazed corner bays, stepped balconies & living mountain planters',
  },
  {
    title: '03 · Complete Architectural Form',
    subtitle: 'Ready-to-live residences, workation floors & ground retail',
  },
];

export function ArchitecturalPlanHero({
  listingCount,
  onListSpace,
}: ArchitecturalPlanHeroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [stageIdx, setStageIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);

  const activeStage = PLAN_STAGES[stageIdx] ?? PLAN_STAGES[0];

  function handleTimeUpdate() {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    const ratio = Math.min(1, Math.max(0, vid.currentTime / vid.duration));
    setProgress(ratio);
    const nextStage = ratio < 0.24 ? 0 : ratio < 0.66 ? 1 : 2;
    if (nextStage !== stageIdx) {
      setStageIdx(nextStage);
    }
  }

  function togglePlayback() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setPaused(false);
    } else {
      vid.pause();
      setPaused(true);
    }
  }

  return (
    <section
      aria-label="Architectural level-by-level showcase"
      className="relative overflow-hidden bg-[#F7F6F1] text-[#0B1A30] border-b border-[#0B1A30]/10"
    >
      {/* Subtle architectural drafting grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(11,26,48,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,26,48,0.045) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-14 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <p className="font-playwrite text-xs sm:text-sm font-normal text-[#0088FF]">
              Azure Squid Properties · Sikkim &amp; Darjeeling
            </p>

            <MaskedHeadline
              text="See inside every stay level by level"
              delay={0.05}
              className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold leading-[1.05] tracking-tight text-[#0B1A30]"
            />

            <p className="text-sm sm:text-base text-[#0B1A30]/72 max-w-lg leading-relaxed">
              From wireframe structure to sunlit terraced living—explore verified Himalayan homestays,
              fiber-ready workation floors, and commercial spaces across East, West, South &amp; North Sikkim.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticWrap>
                <Link
                  to="/explore"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B1A30] hover:bg-[#0088FF] active:scale-[0.99] text-white text-sm font-semibold transition-all whitespace-nowrap"
                >
                  <span>Explore Spaces ({listingCount})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </MagneticWrap>

              <button
                type="button"
                onClick={onListSpace}
                className="min-h-[48px] inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#0B1A30]/15 bg-[#FAFAF7] hover:border-[#0088FF] hover:text-[#0088FF] text-sm font-semibold text-[#0B1A30] transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#0088FF]" />
                <span>List space</span>
              </button>
            </div>

            {/* Live Stage Readout synced to Video Build Timeline */}
            <div className="pt-4 sm:pt-6 border-t border-[#0B1A30]/10 max-w-md space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-xs font-medium text-[#0070D6]">
                  {activeStage.title}
                </p>
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={paused ? 'Play architectural build video' : 'Pause architectural build video'}
                  className="w-9 h-9 rounded-lg border border-[#0B1A30]/12 bg-[#FAFAF7] hover:border-[#0088FF] text-[#0B1A30]/75 hover:text-[#0088FF] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[#0B1A30]/75">
                {activeStage.subtitle}
              </p>
              <div className="h-1 w-full rounded-full bg-[#0B1A30]/10 overflow-hidden">
                <div
                  className="h-full bg-[#0088FF] transition-[width] duration-150 ease-linear"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Architectural Video Canvas (9:16 Vertical Tower Reveal) */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-[9/16] h-[460px] sm:h-[560px] lg:h-[620px] max-w-full rounded-2xl overflow-hidden border border-[#0B1A30]/12 bg-[#FAF9F6] shadow-[0_28px_72px_-20px_rgba(11,26,48,0.18)]"
            >
              <video
                ref={videoRef}
                src={VIDEO_SRC}
                autoPlay={!prefersReducedMotion}
                muted
                loop
                playsInline
                preload="auto"
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setPaused(false)}
                onPause={() => setPaused(true)}
                aria-label="Architectural wireframe to finished terraced residence animation"
                className="w-full h-full object-cover"
              />

              {/* Minimal Corner Elevation Badge */}
              <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#FAFAF7]/90 backdrop-blur-sm border border-[#0B1A30]/10 font-mono text-[10px] font-medium text-[#0B1A30]/80">
                SECTION 01 · ELEVATION STUDY
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
