import { useEffect, useRef } from 'react';
import { pioneerAudio } from '../audio/pioneerAudio';
import {
  drawSegmentedMeter,
  drawVfdBadge,
  getPhosphorPalette,
} from '../engine/vfdSegments';

export interface BottomMeterCanvasProps {
  reverse: boolean;
  lampTest: boolean;
  powerOn: boolean;
  musicEnabled: boolean;
  reducedMotion: boolean;
}

export const BottomMeterCanvas = (props: BottomMeterCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = canvas.clientWidth || 960;
    let cssH = canvas.clientHeight || 40;
    let rafId = 0;
    let peakL = 0;
    let peakR = 0;
    let lastTime = performance.now();

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(280, Math.round(rect.width));
      cssH = Math.max(32, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) * 0.001);
      lastTime = now;
      const p = propsRef.current;
      const palette = getPhosphorPalette(p.reverse);

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Hairline top divider
      ctx.fillStyle = palette.ghostStrong;
      ctx.fillRect(0, 0, cssW, 1);

      if (!p.powerOn) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const telemetry = pioneerAudio.sampleTelemetry(p.reducedMotion ? 1000 : now, 24);
      peakL = telemetry.leftLevel >= peakL ? telemetry.leftLevel : Math.max(telemetry.leftLevel, peakL - dt * 0.45);
      peakR = telemetry.rightLevel >= peakR ? telemetry.rightLevel : Math.max(telemetry.rightLevel, peakR - dt * 0.45);

      const compact = cssW < 640;
      const padX = compact ? 8 : 12;
      const centerW = compact ? 154 : 330;
      const meterW = Math.max(60, (cssW - padX * 2 - centerW - 32) * 0.5);
      const segs = compact ? 14 : 26;
      const barH = 9;
      const y1 = 8;
      const y2 = 22;

      // Left channel L + R stacked stereo meters (or L on left, R on right)
      drawVfdBadge(ctx, { label: 'L', active: true, tone: 'aqua', boxed: false }, padX, y1 - 1, 10, 11, palette, p.lampTest);
      drawVfdBadge(ctx, { label: 'R', active: true, tone: 'aqua', boxed: false }, padX, y2 - 1, 10, 11, palette, p.lampTest);
      drawSegmentedMeter(ctx, padX + 14, y1, meterW, barH, segs, telemetry.leftLevel, peakL, palette, p.lampTest);
      drawSegmentedMeter(ctx, padX + 14, y2, meterW, barH, segs, telemetry.rightLevel, peakR, palette, p.lampTest);

      // Center backlit glass specs strip
      const cx = cssW * 0.5 - centerW * 0.5;
      if (compact) {
        drawVfdBadge(ctx, { label: 'MOSFET 50Wx4', active: true, tone: 'cyan' }, cx + 4, 6, centerW - 8, 13, palette, p.lampTest);
        drawVfdBadge(ctx, { label: p.musicEnabled ? 'AUDIO LIVE' : 'OEL DEH-R6400', active: true, tone: p.musicEnabled ? 'amber' : 'aqua' }, cx + 4, 21, centerW - 8, 13, palette, p.lampTest);
      } else {
        drawVfdBadge(ctx, { label: 'MOSFET 50Wx4', active: true, tone: 'cyan' }, cx + 6, 7, 98, 12, palette, p.lampTest);
        drawVfdBadge(ctx, { label: 'SUPER TUNER III', active: true, tone: 'aqua' }, cx + 110, 7, 114, 12, palette, p.lampTest);
        drawVfdBadge(ctx, { label: 'ORGANIC EL', active: true, tone: 'cyan' }, cx + 230, 7, 94, 12, palette, p.lampTest);

        // dB scale micro-tick legend below badges
        ctx.save();
        ctx.fillStyle = palette.ghostStrong;
        ctx.font = '700 8px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          p.musicEnabled
            ? 'DSP SYNTH LIVE  •  REAL-TIME 3-BAND EEQ  •  IP-BUS ACTIVE'
            : 'RELICWARE ENGINEERING  •  SOFTWARE A MEDIDA  •  IA  •  CLOUD',
          cssW * 0.5,
          29,
        );
        ctx.restore();
      }

      // Right mirrored 16-band micro spectrum equalizer
      const rightX = cssW - padX - meterW - 14;
      const specBands = compact ? 10 : 18;
      const specGap = 2;
      const specBarW = (meterW + 10 - specGap * (specBands - 1)) / specBands;
      const specTop = 6;
      const specH = cssH - 12;

      for (let i = 0; i < specBands; i += 1) {
        const val = p.lampTest ? 1 : (telemetry.bands[Math.floor((i / specBands) * 24)] ?? 0.1);
        const slices = 5;
        const litSlices = Math.round(val * slices);
        const sliceH = (specH - (slices - 1) * 1.5) / slices;
        const bx = rightX + i * (specBarW + specGap);

        for (let s = 0; s < slices; s += 1) {
          const sy = specTop + (slices - 1 - s) * (sliceH + 1.5);
          const lit = s < litSlices;
          ctx.fillStyle = lit
            ? s === slices - 1
              ? palette.red
              : s === slices - 2
                ? palette.amber
                : palette.cyan
            : palette.ghost;
          ctx.fillRect(bx, sy, Math.max(2, specBarW), Math.max(1.5, sliceH));
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="vfd-bottom-canvas"
      aria-label="Medidores estéreo y analizador espectral"
    />
  );
};
