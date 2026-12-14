import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { MaskedHeadline, MagneticWrap } from './motion/LusionPrimitives';

interface ArchitecturalPlanHeroProps {
  listingCount: number;
  onListSpace: () => void;
}

const PLAN_STAGES = [
  {
    title: '01 · Structural Skeleton',
    subtitle: 'Column axes & perimeter footprint · Scroll to zoom into plan',
  },
  {
    title: '02 · Wall Partitions & Circulation',
    subtitle: 'Door swings, staircase core & room boundaries drafting live',
  },
  {
    title: '03 · Complete Architectural Floor Plan',
    subtitle: 'Workation studio, hearth lounge, ridge suite & timber veranda',
  },
];

export function ArchitecturalPlanHero({
  listingCount,
  onListSpace,
}: ArchitecturalPlanHeroProps) {
  const runwayRef = useRef<HTMLElement>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Super fluid spring physics so scroll zoom & linework feel silky and continuous
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 52,
    damping: 22,
    mass: 0.9,
    restDelta: 0.0005,
  });

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    const next = latest < 0.32 ? 0 : latest < 0.66 ? 1 : 2;
    if (next !== stageIdx) {
      setStageIdx(next);
    }
  });

  // Continuous orthographic CAD camera zoom & subtle pan across the 2D building plan
  const planScale = useTransform(smoothProgress, [0, 0.35, 0.72, 1], [0.94, 1.38, 2.02, 2.35]);
  const planX = useTransform(smoothProgress, [0, 0.5, 1], ['4%', '1%', '-3%']);
  const planY = useTransform(smoothProgress, [0, 0.45, 1], ['3%', '-2%', '-6%']);

  // Progressive architectural drafting layer reveals
  const axisOpacity = useTransform(smoothProgress, [0, 0.25, 0.85], [0.55, 0.85, 0.35]);
  const partitionDraw = useTransform(smoothProgress, [0.06, 0.48], [0, 1]);
  const partitionOpacity = useTransform(smoothProgress, [0.04, 0.3], [0.22, 1]);
  const furnitureOpacity = useTransform(smoothProgress, [0.36, 0.68], [0, 0.95]);
  const annotationOpacity = useTransform(smoothProgress, [0.52, 0.82], [0, 1]);

  const activeStage = PLAN_STAGES[stageIdx] ?? PLAN_STAGES[0];

  return (
    <section
      ref={runwayRef}
      aria-label="Scroll-driven architectural building floor plan"
      className="relative bg-black text-white h-[410vh] sm:h-[450vh]"
    >
      {/* Sticky full-viewport monochrome drafting board */}
      <div className="sticky top-14 md:top-16 h-[calc(100svh-56px)] md:h-[calc(100svh-64px)] min-h-[500px] overflow-hidden bg-black">
        {/* Crisp Drafting Grid Background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Pure 2D Architectural CAD Skeleton & Zooming Floor Plan Vector */}
        <div className="absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[6%] pointer-events-none select-none">
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    scale: planScale,
                    x: planX,
                    y: planY,
                    willChange: 'transform',
                  }
            }
            className="w-[94vw] max-w-[820px] aspect-[4/3]"
          >
            <svg
              viewBox="0 0 1000 740"
              className="w-full h-full overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Layer 1: Structural Column Grid Axes & Outer Site Boundary (Visible Immediately) */}
              <motion.g style={{ opacity: axisOpacity }}>
                {/* Site dashed perimeter */}
                <rect
                  x="70"
                  y="60"
                  width="860"
                  height="620"
                  stroke="#FFFFFF"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />

                {/* Vertical Structural Axis Lines A - D */}
                {[
                  { x: 140, label: 'A' },
                  { x: 380, label: 'B' },
                  { x: 620, label: 'C' },
                  { x: 860, label: 'D' },
                ].map((axis) => (
                  <g key={axis.label}>
                    <line
                      x1={axis.x}
                      y1="26"
                      x2={axis.x}
                      y2="710"
                      stroke="#FFFFFF"
                      strokeOpacity="0.22"
                      strokeWidth="1"
                      strokeDasharray="10 6 2 6"
                    />
                    <circle
                      cx={axis.x}
                      cy="26"
                      r="12"
                      stroke="#FFFFFF"
                      strokeOpacity="0.6"
                      strokeWidth="1"
                    />
                    <text
                      x={axis.x}
                      y="30"
                      fill="#FFFFFF"
                      fillOpacity="0.75"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {axis.label}
                    </text>
                  </g>
                ))}

                {/* Horizontal Structural Axis Lines 01 - 03 */}
                {[
                  { y: 120, label: '01' },
                  { y: 400, label: '02' },
                  { y: 610, label: '03' },
                ].map((axis) => (
                  <g key={axis.label}>
                    <line
                      x1="40"
                      y1={axis.y}
                      x2="960"
                      y2={axis.y}
                      stroke="#FFFFFF"
                      strokeOpacity="0.22"
                      strokeWidth="1"
                      strokeDasharray="10 6 2 6"
                    />
                    <circle
                      cx="34"
                      cy={axis.y}
                      r="12"
                      stroke="#FFFFFF"
                      strokeOpacity="0.6"
                      strokeWidth="1"
                    />
                    <text
                      x="34"
                      y={axis.y + 4}
                      fill="#FFFFFF"
                      fillOpacity="0.75"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {axis.label}
                    </text>
                  </g>
                ))}

                {/* Overall Dimension Callout */}
                <line x1="140" y1="68" x2="860" y2="68" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
                <line x1="140" y1="60" x2="140" y2="76" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
                <line x1="860" y1="60" x2="860" y2="76" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
                <rect x="440" y="58" width="120" height="20" fill="#000000" />
                <text
                  x="500"
                  y="72"
                  fill="#FFFFFF"
                  fillOpacity="0.82"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  48&apos;-0&quot; SPAN
                </text>
              </motion.g>

              {/* Layer 2: Primary Structural Skeleton (Columns + Double Perimeter Walls — Always Crisp) */}
              <g>
                {/* Exterior Double-Line Structural Envelope */}
                <rect
                  x="140"
                  y="120"
                  width="720"
                  height="370"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                />
                <rect
                  x="150"
                  y="130"
                  width="700"
                  height="350"
                  stroke="#FFFFFF"
                  strokeOpacity="0.7"
                  strokeWidth="1.2"
                />

                {/* Cantilevered East Sun Terrace / Deck Frame */}
                <rect
                  x="140"
                  y="490"
                  width="720"
                  height="120"
                  stroke="#FFFFFF"
                  strokeOpacity="0.78"
                  strokeWidth="1.8"
                  strokeDasharray="8 5"
                />
                {/* Terrace Structural Joists */}
                {[212, 284, 356, 428, 500, 572, 644, 716, 788].map((jx) => (
                  <line
                    key={jx}
                    x1={jx}
                    y1="490"
                    x2={jx}
                    y2="610"
                    stroke="#FFFFFF"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                  />
                ))}

                {/* Solid Structural Steel/Timber Column Piers at Grid Intersections */}
                {[140, 380, 620, 860].map((cx) =>
                  [120, 400, 490, 610].map((cy) => (
                    <g key={`${cx}-${cy}`}>
                      <rect
                        x={cx - 6}
                        y={cy - 6}
                        width="12"
                        height="12"
                        fill="#FFFFFF"
                      />
                      <rect
                        x={cx - 10}
                        y={cy - 10}
                        width="20"
                        height="20"
                        stroke="#FFFFFF"
                        strokeOpacity="0.35"
                        strokeWidth="0.8"
                      />
                    </g>
                  ))
                )}

                {/* Window Opening Glazing Bars along North & East Facades */}
                <g stroke="#FFFFFF" strokeWidth="1.4">
                  {/* North Studio Window */}
                  <rect x="210" y="117" width="120" height="16" fill="#000000" />
                  <line x1="210" y1="125" x2="330" y2="125" strokeOpacity="0.8" />
                  {/* North Suite Window */}
                  <rect x="670" y="117" width="130" height="16" fill="#000000" />
                  <line x1="670" y1="125" x2="800" y2="125" strokeOpacity="0.8" />
                  {/* South Sliding Glass Doors onto Terrace */}
                  <rect x="220" y="482" width="160" height="16" fill="#000000" />
                  <line x1="220" y1="490" x2="380" y2="490" />
                  <line x1="300" y1="482" x2="300" y2="498" />
                </g>
              </g>

              {/* Layer 3: Interior Partitions, Staircase & Door Swings (Drafting In Smoothly on Scroll) */}
              <motion.g
                style={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: partitionOpacity }
                }
              >
                {/* Main Vertical Partition separating Work Studio & Living Hearth */}
                <motion.line
                  x1="380"
                  y1="130"
                  x2="380"
                  y2="480"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { pathLength: partitionDraw }
                  }
                />
                {/* Vertical Partition separating Living & Suite Wing */}
                <motion.line
                  x1="620"
                  y1="130"
                  x2="620"
                  y2="480"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { pathLength: partitionDraw }
                  }
                />
                {/* Horizontal Partition for Kitchenette & Bath Core */}
                <motion.line
                  x1="150"
                  y1="320"
                  x2="380"
                  y2="320"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { pathLength: partitionDraw }
                  }
                />
                <motion.line
                  x1="620"
                  y1="350"
                  x2="850"
                  y2="350"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { pathLength: partitionDraw }
                  }
                />

                {/* Architectural Door Swings (90 deg CAD quarter-arcs + leaf lines) */}
                {/* Studio Door */}
                <path
                  d="M 380 235 L 432 235 A 52 52 0 0 1 380 287"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="1.4"
                />
                {/* Suite Door */}
                <path
                  d="M 620 260 L 568 260 A 52 52 0 0 0 620 312"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="1.4"
                />
                {/* Terrace Entry Door */}
                <path
                  d="M 490 485 L 490 432 A 53 53 0 0 1 543 485"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="1.4"
                />

                {/* Staircase Core Treads + Direction Arrow */}
                <g stroke="#FFFFFF" strokeWidth="1.2">
                  <rect x="636" y="366" width="198" height="102" strokeOpacity="0.65" />
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((step) => (
                    <line
                      key={step}
                      x1={656 + step * 20}
                      y1="366"
                      x2={656 + step * 20}
                      y2="468"
                      strokeOpacity="0.72"
                    />
                  ))}
                  <line x1="646" y1="417" x2="824" y2="417" strokeOpacity="0.9" />
                  <polyline points="814,410 824,417 814,424" />
                </g>
              </motion.g>

              {/* Layer 4: 2D Architectural Furniture CAD Blocks */}
              <motion.g
                style={
                  prefersReducedMotion
                    ? { opacity: 0.95 }
                    : { opacity: furnitureOpacity }
                }
                stroke="#FFFFFF"
                strokeWidth="1.3"
              >
                {/* Fiber Workation Studio (Top-Left Bay): L-Desk, Dual Monitors, Ergonomic Chair */}
                <path d="M 164 146 H 310 V 184 H 204 V 252 H 164 Z" strokeOpacity="0.9" />
                {/* Dual Monitor CAD outlines */}
                <line x1="205" y1="156" x2="245" y2="156" strokeWidth="2.2" />
                <line x1="255" y1="156" x2="295" y2="156" strokeWidth="2.2" />
                {/* Chair circle */}
                <circle cx="248" cy="212" r="16" strokeDasharray="3 3" strokeOpacity="0.75" />

                {/* Kitchenette & Pantry (Mid-Left Bay): Counter, Sink & Hob */}
                <rect x="158" y="332" width="212" height="44" strokeOpacity="0.85" />
                <rect x="174" y="340" width="38" height="28" strokeOpacity="0.7" />
                <circle cx="268" cy="347" r="6" />
                <circle cx="290" cy="347" r="6" />
                <circle cx="268" cy="362" r="6" />
                <circle cx="290" cy="362" r="6" />

                {/* Central Hearth & Living Lounge: Stone Fireplace, Sectional Sofa, Dining */}
                <rect x="466" y="138" width="68" height="26" fill="#FFFFFF" fillOpacity="0.14" />
                {/* Sectional Sofa */}
                <path d="M 412 210 H 566 V 264 H 458 V 314 H 412 Z" strokeOpacity="0.9" />
                {/* Coffee Table */}
                <rect x="478" y="282" width="66" height="42" strokeOpacity="0.78" />
                {/* Dining Table + 4 Chairs */}
                <rect x="444" y="366" width="112" height="58" strokeOpacity="0.85" />
                <circle cx="472" cy="356" r="9" strokeOpacity="0.6" />
                <circle cx="528" cy="356" r="9" strokeOpacity="0.6" />
                <circle cx="472" cy="434" r="9" strokeOpacity="0.6" />
                <circle cx="528" cy="434" r="9" strokeOpacity="0.6" />

                {/* Panoramic Ridge Suite (Top-Right Bay): King Bed + Pillows + Nightstands */}
                <rect x="692" y="144" width="118" height="148" strokeOpacity="0.92" />
                <rect x="704" y="152" width="42" height="24" strokeOpacity="0.7" />
                <rect x="756" y="152" width="42" height="24" strokeOpacity="0.7" />
                <rect x="660" y="146" width="24" height="28" strokeOpacity="0.7" />
                <rect x="818" y="146" width="24" height="28" strokeOpacity="0.7" />

                {/* East Mountain Deck: Lounge Chairs & Coffee Table */}
                <rect x="200" y="520" width="84" height="36" strokeOpacity="0.68" />
                <rect x="304" y="520" width="84" height="36" strokeOpacity="0.68" />
                <circle cx="294" cy="576" r="14" strokeOpacity="0.55" />
              </motion.g>

              {/* Layer 5: Crisp Room Blueprint Titles & Scale Dimensions */}
              <motion.g
                style={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: annotationOpacity }
                }
              >
                {/* Workation Studio Callout */}
                <g transform="translate(265, 286)">
                  <text fill="#FFFFFF" fontSize="11.5" fontWeight="600" fontFamily="Inter, sans-serif" textAnchor="middle">
                    Workation Studio
                  </text>
                  <text y="15" fill="#FFFFFF" fillOpacity="0.65" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    16&apos;0&quot; × 14&apos;0&quot; · 150 Mbps Fiber
                  </text>
                </g>

                {/* Kitchenette Callout */}
                <g transform="translate(265, 434)">
                  <text fill="#FFFFFF" fontSize="11.5" fontWeight="600" fontFamily="Inter, sans-serif" textAnchor="middle">
                    Kitchen &amp; Pantry
                  </text>
                  <text y="15" fill="#FFFFFF" fillOpacity="0.65" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    16&apos;0&quot; × 11&apos;0&quot; · 176 sq ft
                  </text>
                </g>

                {/* Hearth Lounge Callout */}
                <g transform="translate(500, 192)">
                  <text fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif" textAnchor="middle">
                    Hearth Living Bay
                  </text>
                  <text y="15" fill="#FFFFFF" fillOpacity="0.65" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    18&apos;0&quot; × 22&apos;0&quot; · 396 sq ft
                  </text>
                </g>

                {/* Ridge Suite Callout */}
                <g transform="translate(751, 322)">
                  <text fill="#FFFFFF" fontSize="11.5" fontWeight="600" fontFamily="Inter, sans-serif" textAnchor="middle">
                    Ridge Bedroom Suite
                  </text>
                  <text y="15" fill="#FFFFFF" fillOpacity="0.65" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    16&apos;0&quot; × 15&apos;6&quot; · 248 sq ft
                  </text>
                </g>

                {/* Staircase Label */}
                <text x="735" y="405" fill="#FFFFFF" fillOpacity="0.72" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  UP · 14 RISERS
                </text>

                {/* East Deck Callout */}
                <g transform="translate(560, 554)">
                  <text fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif" textAnchor="middle">
                    East Mountain Timber Veranda
                  </text>
                  <text y="16" fill="#FFFFFF" fillOpacity="0.65" fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    48&apos;0&quot; × 9&apos;6&quot; · Panoramic Kanchenjunga View
                  </text>
                </g>
              </motion.g>

              {/* North Compass Symbol (Bottom Right) */}
              <g transform="translate(906, 650)" opacity="0.75">
                <circle cx="0" cy="0" r="18" stroke="#FFFFFF" strokeWidth="1.2" />
                <line x1="0" y1="-24" x2="0" y2="24" stroke="#FFFFFF" strokeWidth="1" />
                <line x1="-24" y1="0" x2="24" y2="0" stroke="#FFFFFF" strokeWidth="1" />
                <polygon points="0,-16 -4,-5 4,-5" fill="#FFFFFF" />
                <text
                  x="0"
                  y="-28"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  N
                </text>
              </g>
            </svg>
          </motion.div>
        </div>

        {/* Minimal Monochrome Left Scrim so headline text remains cleanly readable */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/25 via-45% to-transparent pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none"
        />

        {/* Ultra-Clean Minimal Overlay (Zero Options / Zero Control Bars) */}
        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12 pb-20 sm:pb-12 flex flex-col justify-between pointer-events-none">
          <div className="max-w-md space-y-3 sm:space-y-4 pointer-events-auto">
            <p className="font-playwrite text-xs sm:text-sm font-normal text-white/75">
              Azure Squid Properties · Sikkim &amp; Darjeeling
            </p>

            <MaskedHeadline
              text="See inside every stay level by level"
              delay={0.06}
              className="font-display text-[28px] sm:text-5xl font-semibold leading-[1.08] tracking-tight text-white"
            />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticWrap>
                <Link
                  to="/explore"
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 active:scale-[0.99] text-black text-sm font-semibold transition-all whitespace-nowrap"
                >
                  <span>Explore Spaces ({listingCount})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </MagneticWrap>

              <button
                type="button"
                onClick={onListSpace}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-white/85 hover:text-white underline decoration-white/35 underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-white/85" />
                <span>List space</span>
              </button>
            </div>
          </div>

          {/* Quiet Monochrome Plan Readout */}
          <div className="space-y-0.5 max-w-sm">
            <p className="font-mono text-xs font-medium text-white/65">
              {activeStage.title}
            </p>
            <p className="text-xs sm:text-sm text-white/90">
              {activeStage.subtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
