import { useEffect, useRef } from 'react';

export const OverseerCore = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let width = 0;
    let height = 0;
    let animationFrameId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let time = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (!prefersReducedMotion) {
        time += 0.0035;
      }

      const cx = width / 2;
      const cy = height / 2;

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle architectural hexagonal grid
      ctx.strokeStyle = 'rgba(230, 0, 0, 0.025)';
      ctx.lineWidth = 1;
      const hexRadius = 64;
      const hexWidth = Math.sqrt(3) * hexRadius;
      const hexHeight = 2 * hexRadius;

      const cols = Math.ceil(width / hexWidth) + 2;
      const rows = Math.ceil(height / hexHeight) + 2;

      for (let i = -cols / 2; i <= cols / 2; i++) {
        for (let j = -rows / 2; j <= rows / 2; j++) {
          const x = i * hexWidth + (j % 2 === 0 ? 0 : hexWidth / 2);
          const y = j * hexHeight * 0.75;

          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const angle = (Math.PI / 3) * k;
            const hx = x + hexRadius * 0.9 * Math.cos(angle);
            const hy = y + hexRadius * 0.9 * Math.sin(angle);
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Precision counter-rotating orbital rings (no fake game telemetry labels)
      for (let r = 1; r <= 4; r++) {
        ctx.save();
        const baseRadius = 110 + r * 85;
        const radius = baseRadius + Math.sin(time * 3 + r) * 4;

        ctx.rotate(time * (r % 2 === 0 ? 0.22 : -0.15) * r);

        ctx.beginPath();
        ctx.setLineDash([16 * r, 24 * r, 6, 32]);
        ctx.strokeStyle = `rgba(230, 0, 0, ${0.04 + 0.025 * r})`;
        ctx.lineWidth = 1 + r * 0.35;
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        const numNodes = 4 + r * 2;
        for (let a = 0; a < Math.PI * 2; a += (Math.PI * 2) / numNodes) {
          const dx = Math.cos(a) * radius;
          const dy = Math.sin(a) * radius;
          const nodeAlpha = 0.16 + Math.max(0, Math.sin(time * 6 + a + r)) * 0.4;
          ctx.fillStyle = `rgba(255, 65, 65, ${nodeAlpha})`;
          ctx.fillRect(dx - 2.5, dy - 2.5, 5, 5);
        }
        ctx.restore();
      }

      // Subtle central pulse glow
      ctx.beginPath();
      const coreRadius = 14 + Math.sin(time * 8) * 3;
      ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230, 0, 0, 0.35)';
      ctx.shadowBlur = 32;
      ctx.shadowColor = '#e60000';
      ctx.fill();
      ctx.shadowBlur = 0;

      // Crosshair axes
      ctx.strokeStyle = 'rgba(230, 0, 0, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-Math.max(width, height), 0);
      ctx.lineTo(Math.max(width, height), 0);
      ctx.moveTo(0, -Math.max(width, height));
      ctx.lineTo(0, Math.max(width, height));
      ctx.stroke();

      ctx.restore();

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    const handleResize = () => {
      resize();
      if (prefersReducedMotion) {
        draw();
      }
    };

    resize();
    draw();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
        opacity: 0.45,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  );
};
