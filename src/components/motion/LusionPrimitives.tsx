import { useRef, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  type MotionProps,
} from 'motion/react';

const LUSION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Hairline scroll-progress indicator pinned along the top of the viewport.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#0088FF] via-[#00D2FF] to-[#0088FF] z-50 pointer-events-none"
    />
  );
}

/**
 * Lusion-style word-by-word masked curtain typography reveal.
 */
export function MaskedHeadline({
  text,
  className = '',
  delay = 0,
  as = 'h1',
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3';
}) {
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] mr-[0.26em] last:mr-0"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '115%', opacity: 0, rotate: 2.2 }}
            animate={{ y: '0%', opacity: 1, rotate: 0 }}
            transition={{
              duration: 0.72,
              delay: delay + idx * 0.055,
              ease: LUSION_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/**
 * Scroll-triggered clip-path + vertical glide intro/outro fade transition.
 */
export function ClipReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 26,
        scale: 0.97,
        clipPath: 'inset(8% 0% 0% 0% round 12px)',
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
        clipPath: 'inset(0% 0% 0% 0% round 12px)',
      }}
      viewport={{ once: false, amount: 0.14 }}
      transition={{
        duration: 0.65,
        delay,
        ease: LUSION_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Magnetic spring pull wrapper for high-impact Lusion CTAs.
 */
export function MagneticWrap({
  children,
  className = '',
  strength = 0.22,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
} & MotionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 18 });
  const y = useSpring(rawY, { stiffness: 260, damping: 18 });

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
  }

  function handleLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x, y }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

const SIKKIM_TICKER_STOPS = [
  'GANGTOK MG MARG',
  'UPPER PELLING RIDGE',
  'RAVANGLA TEA HILLS',
  'LACHUNG ALPINE VALLEY',
  'TADONG FIBER WORKATIONS',
  'TEMI TEA ESTATE',
  'DEORALI STAYS',
  'KALIMPONG FOOTHILLS',
];

/**
 * Continuous Lusion-inspired editorial corridor marquee ticker.
 */
export function SikkimMarqueeTicker() {
  const items = [...SIKKIM_TICKER_STOPS, ...SIKKIM_TICKER_STOPS];

  return (
    <div
      aria-label="Sikkim property corridors"
      className="bg-transparent border-y border-[#0B1A30]/10 backdrop-blur-[2px] overflow-hidden py-3.5 select-none"
    >
      <motion.div
        className="flex items-center gap-8 whitespace-nowrap w-max"
        animate={{ x: ['0%', '-50%'] }}
        transition={{
          duration: 32,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        {items.map((stop, idx) => (
          <span
            key={`${stop}-${idx}`}
            className="inline-flex items-center gap-8 text-xs font-mono tracking-[0.18em] text-[#0B1A30]/80"
          >
            <span>{stop}</span>
            <span aria-hidden="true" className="text-[#1155CC] text-sm">
              ◆
            </span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}
