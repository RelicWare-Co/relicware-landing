import { useEffect, useRef } from 'react';
import type { OelModeId } from '../data/siteConfig';
import { pioneerAudio } from '../audio/pioneerAudio';
import { OelMatrixEngine } from '../engine/oelVisualizer';
import { getPhosphorPalette } from '../engine/vfdSegments';

export interface OelCinemaCanvasProps {
  mode: OelModeId;
  reverse: boolean;
  lampTest: boolean;
  bootProgress: number;
  powerOn: boolean;
  fullCinema: boolean;
  reducedMotion: boolean;
  onCycleMode: () => void;
}

export const OelCinemaCanvas = (props: OelCinemaCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<OelMatrixEngine | null>(null);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!engineRef.current) {
      engineRef.current = new OelMatrixEngine(152, 62);
    }

    let cssW = canvas.clientWidth || 480;
    let cssH = canvas.clientHeight || 220;
    let rafId = 0;
    let lastTime = performance.now();

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(180, Math.round(rect.width));
      cssH = Math.max(100, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep crisp authentic Pioneer OEL pixel pitch (~3.5-4.5px per cell)
      const targetPitch = propsRef.current.fullCinema ? 4.4 : 3.6;
      const cols = Math.max(92, Math.min(224, Math.round(cssW / targetPitch)));
      const rows = Math.max(42, Math.min(96, Math.round(cssH / targetPitch)));
      engineRef.current?.resize(cols, rows);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.06, (now - lastTime) * 0.001);
      lastTime = now;
      const p = propsRef.current;
      const palette = getPhosphorPalette(p.reverse);

      if (!p.powerOn) {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, cssW, cssH);
        rafId = requestAnimationFrame(loop);
        return;
      }

      const telemetry = pioneerAudio.sampleTelemetry(now, 24);
      engineRef.current?.renderToCanvas(ctx, cssW, cssH, now, dt, p.mode, telemetry, palette, {
        lampTest: p.lampTest,
        bootProgress: p.bootProgress,
        reducedMotion: p.reducedMotion,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [props.fullCinema]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    engineRef.current?.triggerRipple(nx, ny);
    pioneerAudio.triggerEnergyBurst(0.45);
  };

  return (
    <canvas
      ref={canvasRef}
      className="oel-cinema-canvas"
      onPointerDown={handlePointerDown}
      onDoubleClick={props.onCycleMode}
      title="Clic para onda OEL · Doble clic para cambiar animación Pioneer"
      aria-label={`Animación Organic EL modo ${props.mode}`}
    />
  );
};
