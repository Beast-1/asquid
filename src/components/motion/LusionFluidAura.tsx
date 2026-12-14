import { useEffect, useRef } from 'react';

/**
 * Featherlight, silky 60fps Lusion-style fluid aurora & flowing wave backdrop
 * in midnight navy (#0B1A30), electric azure (#0088FF), and cyan (#00D2FF).
 * Reacts organically to pointer movement with spring smoothing.
 */
export function LusionFluidAura({
  transparent = false,
  className = '',
}: {
  transparent?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(rect?.width ?? window.innerWidth, 320);
      height = Math.max(rect?.height ?? 520, 320);
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetX = width * 0.68;
    let targetY = height * 0.42;
    let smoothX = targetX;
    let smoothY = targetY;

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', resize);

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = prefersReduced ? 0 : (now - start) * 0.00055;

      // Fluid spring follow toward cursor
      smoothX += (targetX - smoothX) * 0.06;
      smoothY += (targetY - smoothY) * 0.06;

      if (transparent) {
        ctx.clearRect(0, 0, width, height);
      } else {
        // Deep midnight navy base
        ctx.fillStyle = '#0B1A30';
        ctx.fillRect(0, 0, width, height);
      }

      // Blob 1: Cursor-following electric cyan/azure glow
      const g1 = ctx.createRadialGradient(
        smoothX,
        smoothY,
        10,
        smoothX,
        smoothY,
        Math.max(width, height) * 0.55
      );
      g1.addColorStop(0, 'rgba(0, 210, 255, 0.24)');
      g1.addColorStop(0.42, 'rgba(0, 136, 255, 0.14)');
      g1.addColorStop(1, 'rgba(11, 26, 48, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Blob 2: Drifting Himalayan deep teal/pine aura
      const ox2 = width * (0.28 + Math.sin(t * 0.9) * 0.12);
      const oy2 = height * (0.72 + Math.cos(t * 0.7) * 0.14);
      const g2 = ctx.createRadialGradient(
        ox2,
        oy2,
        10,
        ox2,
        oy2,
        Math.max(width, height) * 0.5
      );
      g2.addColorStop(0, 'rgba(30, 77, 59, 0.34)');
      g2.addColorStop(0.5, 'rgba(0, 136, 255, 0.09)');
      g2.addColorStop(1, 'rgba(11, 26, 48, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Blob 3: Upper-right alpine blue wave
      const ox3 = width * (0.82 + Math.cos(t * 1.1) * 0.08);
      const oy3 = height * (0.2 + Math.sin(t * 0.8) * 0.1);
      const g3 = ctx.createRadialGradient(
        ox3,
        oy3,
        10,
        ox3,
        oy3,
        Math.max(width, height) * 0.42
      );
      g3.addColorStop(0, 'rgba(0, 136, 255, 0.22)');
      g3.addColorStop(1, 'rgba(11, 26, 48, 0)');
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, width, height);

      // Flowing Lusion silk wave ribbons across background
      ctx.lineWidth = 1.15;
      for (let w = 0; w < 5; w++) {
        ctx.beginPath();
        const alpha = 0.06 + w * 0.025;
        ctx.strokeStyle =
          w % 2 === 0
            ? `rgba(0, 210, 255, ${alpha})`
            : `rgba(250, 250, 247, ${alpha * 0.65})`;

        const baseY = height * (0.34 + w * 0.12);
        const pullInfluence = ((smoothY - baseY) / height) * 42;

        for (let x = 0; x <= width; x += 28) {
          const distCursor = Math.exp(-Math.pow((x - smoothX) / (width * 0.28), 2));
          const y =
            baseY +
            Math.sin(x * 0.0045 + t * (1.2 + w * 0.25) + w) * (28 + w * 6) +
            Math.cos(x * 0.009 - t * 0.8) * 14 +
            pullInfluence * distCursor;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
    };
  }, [transparent]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
}
