import { useEffect, useRef } from 'react';
import {
  draw14SegString,
  drawSegmentedMeter,
  drawVfdBadge,
  getPhosphorPalette,
} from '../engine/vfdSegments';
import { pioneerAudio } from '../audio/pioneerAudio';

// Crisp 5x7 custom pixel-matrix glyphs for the iconic OEL RELICWARE brand banner
const BIG_PIXEL_FONT: Record<string, string[]> = {
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export interface OelBannerCanvasProps {
  /** Large pixel dot-matrix title rendered onto the OEL grid */
  title: string;
  /** Right-side 14-segment VFD readout (e.g. "ENG", "TRK01", "99.9%", "4-CH", "TX-ON") */
  segReadout: string;
  /** Compact sub-badge label */
  badgeLabel: string;
  badgeTone?: 'cyan' | 'aqua' | 'amber' | 'red';
  /** Optional segmented meter value (0..1) */
  meterLevel?: number;
  /** Show live reactive audio waveform under the title */
  showWave?: boolean;
  reverse: boolean;
  reducedMotion: boolean;
}

export const OelBannerCanvas = (props: OelBannerCanvasProps) => {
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

    let cssW = canvas.clientWidth || 560;
    let cssH = canvas.clientHeight || 76;
    let rafId = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(220, Math.round(rect.width));
      cssH = Math.max(54, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const p = propsRef.current;
      const palette = getPhosphorPalette(p.reverse);
      const t = p.reducedMotion ? 0 : now * 0.001;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Authentic etched OEL dot-matrix background grid matching the Dolphin canvas pitch
      const pitch = 3.5;
      const dot = 2.55;
      const cols = Math.floor(cssW / pitch);
      const rows = Math.floor(cssH / pitch);
      ctx.fillStyle = palette.ghost;
      for (let r = 0; r < rows; r += 1) {
        const y = r * pitch;
        for (let c = 0; c < cols; c += 1) {
          ctx.fillRect(c * pitch, y, dot, dot);
        }
      }

      // Compute right-side 14-segment readout reservation
      const compact = cssW < 420;
      const segCount = Math.min(5, Math.max(3, p.segReadout.replace(/\./g, '').length));
      const segW = compact ? 11 : 14;
      const segH = compact ? 24 : 30;
      const segGap = 3.5;
      const rightReserve = segCount * (segW + segGap) + 18;
      const titleAreaW = cssW - rightReserve - 10;

      // Render large Pioneer dot-matrix pixel wordmark on the left
      const cleanTitle = p.title
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase();
      const totalTitleCols = cleanTitle.length * 6 - 1;
      const maxCellByW = titleAreaW / Math.max(1, totalTitleCols);
      const maxCellByH = (cssH - (p.showWave ? 22 : 16)) / 7;
      const cell = Math.max(2.6, Math.min(5.8, maxCellByW, maxCellByH));
      const pxSize = Math.max(1.8, cell - 0.9);
      const startX = 8;
      const startY = Math.max(6, Math.floor((cssH - (p.showWave ? 16 : 8) - cell * 7) * 0.5));

      // Diagonal gleaming phosphor sweep (authentic Pioneer OEL title sheen)
      const sheenCol = ((t * 28) % (totalTitleCols + 36)) - 18;

      ctx.save();
      for (let i = 0; i < cleanTitle.length; i += 1) {
        const glyph = BIG_PIXEL_FONT[cleanTitle[i]] ?? BIG_PIXEL_FONT[' '];
        for (let r = 0; r < 7; r += 1) {
          for (let c = 0; c < 5; c += 1) {
            if (glyph[r]?.[c] !== '1') continue;
            const gx = i * 6 + c;
            const px = startX + gx * cell;
            const py = startY + r * cell;
            const dist = Math.abs(gx - r * 0.65 - sheenCol);
            const isSheen = !p.reducedMotion && dist < 2.2;

            if (palette.reverse) {
              ctx.fillStyle = palette.cyan;
              ctx.shadowBlur = 0;
            } else if (isSheen) {
              ctx.fillStyle = '#ffffff';
              ctx.shadowColor = palette.cyanGlow;
              ctx.shadowBlur = 8;
            } else {
              ctx.fillStyle = r < 2 ? '#c4fdff' : palette.cyan;
              ctx.shadowColor = palette.cyanGlow;
              ctx.shadowBlur = 5;
            }
            ctx.fillRect(px, py, pxSize, pxSize);
          }
        }
      }
      ctx.restore();

      // Amber period pixel dot after RELICWARE title
      if (cleanTitle === 'RELICWARE') {
        const dotX = startX + totalTitleCols * cell + cell * 0.8;
        const dotY = startY + 5.2 * cell;
        ctx.save();
        ctx.fillStyle = palette.amber;
        ctx.shadowColor = palette.amberGlow;
        ctx.shadowBlur = palette.reverse ? 0 : 8;
        ctx.fillRect(dotX, dotY, cell * 1.35, cell * 1.35);
        ctx.restore();
      }

      // Optional reactive OEL oscilloscope / equalizer trace below title
      if (p.showWave) {
        const telemetry = pioneerAudio.sampleTelemetry(p.reducedMotion ? 1200 : now, 24);
        const waveY = cssH - 9;
        const waveW = titleAreaW - 8;
        const stepX = 4;
        const count = Math.floor(waveW / stepX);
        ctx.save();
        ctx.fillStyle = palette.aqua;
        ctx.shadowColor = palette.cyanGlow;
        ctx.shadowBlur = palette.reverse ? 0 : 4;
        for (let i = 0; i < count; i += 1) {
          const bandVal = telemetry.bands[i % telemetry.bands.length] ?? 0.2;
          const dy = Math.sin(i * 0.45 - t * 6.5) * (1.2 + bandVal * 3.8);
          ctx.fillRect(startX + i * stepX, waveY + dy, 2.4, 2.4);
        }
        ctx.restore();
      }

      // Right side: crisp vertical phosphor divider + 14-segment readout + status badge
      const divX = cssW - rightReserve - 2;
      ctx.fillStyle = palette.ghostStrong;
      ctx.fillRect(divX, 6, 1, cssH - 12);

      const segX = divX + 8;
      const segY = 8;
      draw14SegString(ctx, p.segReadout, segX, segY, segW, segH, palette, {
        spacing: segGap,
        color: p.badgeTone === 'amber' ? palette.amber : palette.cyan,
        glow: p.badgeTone === 'amber' ? palette.amberGlow : palette.cyanGlow,
      });

      const badgeW = rightReserve - 16;
      const badgeY = segY + segH + 7;
      if (p.meterLevel !== undefined) {
        drawSegmentedMeter(
          ctx,
          segX,
          badgeY + 1,
          badgeW,
          8,
          14,
          p.meterLevel,
          p.meterLevel,
          palette,
        );
      } else {
        drawVfdBadge(
          ctx,
          { label: p.badgeLabel, active: true, tone: p.badgeTone ?? 'aqua' },
          segX,
          badgeY,
          badgeW,
          13,
          palette,
        );
      }

      // Bottom hairline phosphor border
      ctx.fillStyle = palette.ghostStrong;
      ctx.fillRect(0, cssH - 1, cssW, 1);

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
      className="oel-banner-canvas"
      aria-label={`${props.title} ${props.segReadout}`}
    />
  );
};
