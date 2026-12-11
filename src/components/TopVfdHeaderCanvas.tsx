import { useEffect, useRef } from 'react';
import type { EqPresetConfig, RadioChannel } from '../data/siteConfig';
import {
  draw14SegString,
  draw7SegString,
  drawDotMatrixMarquee,
  drawMiniEqCurve,
  drawVfdBadge,
  getPhosphorPalette,
  type VfdBadgeItem,
} from '../engine/vfdSegments';

export interface TopVfdHeaderProps {
  channel: RadioChannel;
  activeServiceCode?: string;
  eq: EqPresetConfig;
  loud: boolean;
  attenuated: boolean;
  volume: number;
  reverse: boolean;
  musicEnabled: boolean;
  lampTest: boolean;
  reducedMotion: boolean;
  powerOn: boolean;
  osdMessage: string | null;
}

export const TopVfdHeaderCanvas = (props: TopVfdHeaderProps) => {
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
    let cssH = canvas.clientHeight || 88;
    let rafId = 0;
    let scrollCol = 0;
    let lastTime = performance.now();

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(280, Math.round(rect.width));
      cssH = Math.max(66, Math.round(rect.height));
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

      // Subtle glass horizontal divider hairline at bottom
      ctx.fillStyle = palette.ghostStrong;
      ctx.fillRect(0, cssH - 1, cssW, 1);

      if (!p.powerOn) {
        // Standby mode: faintly etched unlit segments + live dimly lit Pioneer clock
        const nowDate = new Date();
        const hh = String(nowDate.getHours()).padStart(2, '0');
        const mm = String(nowDate.getMinutes()).padStart(2, '0');
        draw7SegString(
          ctx,
          `${hh}:${mm}`,
          cssW * 0.5 - 52,
          cssH * 0.5 - 15,
          18,
          30,
          palette,
          { colonBlink: Math.floor(now / 500) % 2 === 0 },
        );
        rafId = requestAnimationFrame(draw);
        return;
      }

      if (!p.reducedMotion) {
        scrollCol += dt * 20;
      }

      const compact = cssW < 700;
      const ultraCompact = cssW < 480;
      const padX = compact ? 8 : 12;

      // -----------------------------------------------------------------
      // 1. LEFT SECTION: Band Indicators + Giant 14-Segment Freq/Track
      // -----------------------------------------------------------------
      const bands: RadioChannel['band'][] = ['FM1', 'FM2', 'FM3', 'CD', 'AUX', 'OEL'];
      const bandW = ultraCompact ? 24 : 28;
      const bandH = 12;
      const bandGap = 3;

      // Arrange 6 band badges in 2x3 micro-grid on far left
      const leftStartX = padX;
      const bandGridW = bandW * 2 + bandGap;
      if (!ultraCompact) {
        bands.forEach((b, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          drawVfdBadge(
            ctx,
            {
              label: b,
              active: p.channel.band === b,
              tone: b === 'OEL' ? 'aqua' : b === 'AUX' ? 'amber' : 'cyan',
            },
            leftStartX + col * (bandW + bandGap),
            9 + row * (bandH + 4),
            bandW,
            bandH,
            palette,
            p.lampTest,
          );
        });
      }

      const freqX = ultraCompact ? padX : leftStartX + bandGridW + 10;
      const readoutStr =
        p.channel.id === 'servicios' && p.activeServiceCode
          ? `TRK ${p.activeServiceCode}`
          : p.channel.freq;
      const segW = ultraCompact ? 13 : compact ? 15 : 18;
      const segH = ultraCompact ? 28 : compact ? 32 : 38;
      const freqY = compact ? 10 : 12;

      const afterFreqX = draw14SegString(ctx, readoutStr, freqX, freqY, segW, segH, palette, {
        spacing: ultraCompact ? 3.5 : 4.5,
        fixedSlots: 5,
        lampTest: p.lampTest,
      });

      // Unit badges stacked beside main readout (MHz / TRK / BUS / OEL)
      const unitX = afterFreqX + 2;
      const units: RadioChannel['unit'][] = ['MHz', 'TRK', 'BUS', 'OEL'];
      if (!ultraCompact) {
        units.forEach((u, idx) => {
          drawVfdBadge(
            ctx,
            {
              label: u,
              active: p.channel.unit === u,
              tone: u === 'BUS' ? 'amber' : 'aqua',
              boxed: false,
            },
            unitX,
            freqY + idx * 10,
            24,
            9,
            palette,
            p.lampTest,
          );
        });
      }

      // Preset indicator + Channel short code under freq
      const subY = freqY + segH + 7;
      drawVfdBadge(
        ctx,
        { label: `P${p.channel.preset}`, active: true, tone: 'amber' },
        freqX,
        subY,
        24,
        13,
        palette,
        p.lampTest,
      );
      drawVfdBadge(
        ctx,
        { label: p.channel.shortLabel, active: true, tone: 'cyan' },
        freqX + 28,
        subY,
        ultraCompact ? 70 : 88,
        13,
        palette,
        p.lampTest,
      );

      // -----------------------------------------------------------------
      // 2. RIGHT SECTION: Live 7-Seg Clock + Volume + Mini EQ Curve
      // -----------------------------------------------------------------
      const nowDate = new Date();
      const hh = String(nowDate.getHours()).padStart(2, '0');
      const mm = String(nowDate.getMinutes()).padStart(2, '0');
      const colonOn = Math.floor(now / 500) % 2 === 0;

      const clockDigitW = ultraCompact ? 10 : 12;
      const clockDigitH = ultraCompact ? 20 : 24;
      const clockTotalW = clockDigitW * 4 + 20;
      const rightEdge = cssW - padX;
      const clockX = rightEdge - clockTotalW;

      draw7SegString(ctx, `${hh}:${mm}`, clockX, 10, clockDigitW, clockDigitH, palette, {
        spacing: 3,
        colonBlink: colonOn,
        lampTest: p.lampTest,
      });

      // VOL 42 segmented readout under clock
      const volText = p.attenuated ? 'ATT' : String(p.volume).padStart(2, '0');
      drawVfdBadge(
        ctx,
        {
          label: 'VOL',
          active: !p.attenuated,
          tone: 'aqua',
          boxed: false,
        },
        clockX,
        42,
        22,
        12,
        palette,
        p.lampTest,
      );
      draw7SegString(ctx, volText, clockX + 24, 39, 9.5, 18, palette, {
        spacing: 2.5,
        color: p.attenuated ? palette.amber : palette.cyan,
        glow: p.attenuated ? palette.amberGlow : palette.cyanGlow,
        lampTest: p.lampTest,
      });

      // Mini 7-band Pioneer Easy EQ Curve left of clock
      let rightBlockStartX = clockX - 8;
      if (!ultraCompact) {
        const eqW = compact ? 58 : 74;
        const eqX = clockX - eqW - 10;
        drawMiniEqCurve(ctx, eqX, 10, eqW, 56, p.eq.curve, p.eq.short, palette, p.lampTest);
        rightBlockStartX = eqX - 10;
      }

      // -----------------------------------------------------------------
      // 3. CENTER SECTION: 20-Badge VFD Annunciator Matrix + RDS Marquee
      // -----------------------------------------------------------------
      const centerStartX = ultraCompact ? freqX + 104 : unitX + 32;
      const centerW = rightBlockStartX - centerStartX;

      if (centerW > 130) {
        const row1: VfdBadgeItem[] = [
          { label: 'ST', active: true, tone: 'red' },
          { label: 'LOC', active: p.channel.id === 'inicio' || p.channel.id === 'contacto', tone: 'cyan' },
          { label: 'LOUD', active: p.loud, tone: 'amber' },
          { label: 'SFEQ', active: p.eq.id !== 'flat', tone: 'cyan' },
          { label: 'EEQ', active: true, tone: 'aqua' },
          { label: 'SLA', active: p.channel.id === 'estandar', tone: 'cyan' },
          { label: 'SW', active: p.loud || p.eq.id === 'sbass', tone: 'cyan' },
          { label: 'CD-TXT', active: p.channel.id === 'servicios', tone: 'aqua' },
          { label: 'ATT', active: p.attenuated, tone: 'red' },
          { label: 'REV', active: p.reverse, tone: 'amber' },
        ];

        const row2: VfdBadgeItem[] = [
          { label: 'OEL', active: true, tone: 'aqua' },
          { label: 'IP-BUS', active: p.channel.id === 'contacto' || p.musicEnabled, tone: 'cyan' },
          { label: 'AUDIO', active: p.musicEnabled, tone: 'amber' },
          { label: '99.9%', active: p.channel.id === 'estandar' || p.channel.id === 'inicio', tone: 'aqua' },
          { label: 'CI/CD', active: p.channel.id === 'estandar' || p.channel.id === 'enfoque', tone: 'cyan' },
          { label: 'Z-TRUST', active: p.channel.id === 'estandar' || p.channel.id === 'servicios', tone: 'cyan' },
          { label: 'AI-OS', active: p.channel.id === 'servicios' || p.channel.id === 'inicio', tone: 'aqua' },
          { label: 'ONLINE', active: true, tone: 'red' },
        ];

        const drawBadgeRow = (items: VfdBadgeItem[], yPos: number) => {
          const gap = 4;
          const bw = Math.min(54, Math.floor((centerW - gap * (items.length - 1)) / items.length));
          if (bw < 24) {
            // Render subset that cleanly fits on medium screens
            const fitCount = Math.max(3, Math.floor(centerW / 38));
            const sliced = items.slice(0, fitCount);
            const sbw = Math.floor((centerW - gap * (sliced.length - 1)) / sliced.length);
            sliced.forEach((b, i) => {
              drawVfdBadge(ctx, b, centerStartX + i * (sbw + gap), yPos, sbw, 13, palette, p.lampTest);
            });
            return;
          }
          const totalW = bw * items.length + gap * (items.length - 1);
          const ox = centerStartX + Math.floor((centerW - totalW) * 0.5);
          items.forEach((b, i) => {
            drawVfdBadge(ctx, b, ox + i * (bw + gap), yPos, bw, 13, palette, p.lampTest);
          });
        };

        drawBadgeRow(row1, 9);
        drawBadgeRow(row2, 26);

        // Scrolling 5x7 Pixel Dot-Matrix RDS / CD-TEXT Marquee Strip
        // When an OSD confirmation message is active, render it directly inside the dot-matrix box (authentic Pioneer DEH-P6400!)
        const marqueeY = 45;
        const marqueeH = Math.max(18, cssH - marqueeY - 8);
        const showingOsd = Boolean(p.osdMessage && !p.lampTest);
        ctx.save();
        ctx.strokeStyle = showingOsd ? palette.amber : palette.ghostStrong;
        ctx.lineWidth = 1;
        if (showingOsd) {
          ctx.fillStyle = palette.reverse
            ? 'rgba(124, 36, 0, 0.14)'
            : 'rgba(255, 170, 44, 0.12)';
          ctx.fillRect(centerStartX + 0.5, marqueeY + 0.5, centerW - 1, marqueeH - 1);
        }
        ctx.strokeRect(centerStartX + 0.5, marqueeY + 0.5, centerW - 1, marqueeH - 1);
        ctx.restore();

        if (showingOsd && p.osdMessage) {
          const osdPalette = {
            ...palette,
            cyan: palette.amber,
            cyanGlow: palette.amberGlow,
          };
          drawDotMatrixMarquee(
            ctx,
            `* ${p.osdMessage} *`,
            centerStartX + 4,
            marqueeY + 2,
            centerW - 8,
            marqueeH - 4,
            0,
            osdPalette,
            false,
            true,
          );
        } else {
          drawDotMatrixMarquee(
            ctx,
            p.channel.marquee,
            centerStartX + 4,
            marqueeY + 2,
            centerW - 8,
            marqueeH - 4,
            scrollCol,
            palette,
            p.lampTest,
          );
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
      className="vfd-top-canvas"
      aria-label="Indicadores segmentados Pioneer DEH-R6400"
    />
  );
};
