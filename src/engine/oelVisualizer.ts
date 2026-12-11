import type { OelModeId } from '../data/siteConfig';
import type { AudioTelemetry } from '../audio/pioneerAudio';
import type { PhosphorPalette } from './vfdSegments';

/**
 * Pioneer DEH-P6400 Authentic Dot-Matrix Organic EL (OEL) Framebuffer Engine
 *
 * Simulates a discrete self-illuminating blue/cyan/ice-white/amber OEL pixel grid
 * with real temporal phosphor persistence (afterglow trails), unlit dark pixel cell
 * etching, Reverse Demo polarity inversion, Lamp-Test ignition sweep, and ALL SIX
 * iconic Pioneer DEH-P6400 entertainment animations:
 *   1. DOLPHIN   — Leaping articulated dolphins, ocean waves, splashes & bubbles
 *   2. SPECTRUM  — 24-band horizontal-slice equalizer with falling peak-hold bars
 *   3. VU METER  — Dual curved analog needle meters (-20..+3 dB) with redline
 *   4. 3D CUBES  — Nested rotating 3D wireframe cubes over infinite perspective grid
 *   5. F1 RACE   — Curving perspective F1 track, kerbs, pixel F1 car & RPM bar
 *   6. CLOCK     — Large sculpted dot-matrix time + swinging luminous pendulum
 */

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface BubbleParticle {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

const MINI_FONT: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  ':': ['000', '010', '000', '010', '000'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  L: ['100', '100', '100', '100', '111'],
  R: ['110', '101', '110', '101', '101'],
  P: ['111', '101', '111', '100', '100'],
  E: ['111', '100', '110', '100', '111'],
  A: ['010', '101', '111', '101', '101'],
  K: ['101', '101', '110', '101', '101'],
  D: ['110', '101', '101', '101', '110'],
  B: ['110', '101', '110', '101', '110'],
  V: ['101', '101', '101', '101', '010'],
  U: ['101', '101', '101', '101', '111'],
  M: ['101', '111', '111', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  C: ['111', '100', '100', '100', '111'],
  O: ['111', '101', '101', '101', '111'],
  N: ['101', '111', '111', '111', '101'],
  T: ['111', '010', '010', '010', '010'],
  I: ['111', '010', '010', '010', '111'],
  W: ['101', '101', '111', '111', '101'],
  F: ['111', '100', '110', '100', '100'],
  ' ': ['000', '000', '000', '000', '000'],
};

export class OelMatrixEngine {
  private cols: number;
  private rows: number;
  /** Primary cyan phosphor buffer [0..1] */
  private buf: Float32Array;
  /** Accent (amber/red) phosphor buffer [0..1] for VU redzone, spectrum peaks, F1 tail-light */
  private accentBuf: Float32Array;
  private specPeaks: Float32Array;
  private vuLeft = 0.1;
  private vuRight = 0.1;
  private vuLeftVel = 0;
  private vuRightVel = 0;
  private splashes: SplashParticle[] = [];
  private bubbles: BubbleParticle[] = [];
  private prevDolphinAbove: boolean[] = [false, false, false];

  constructor(cols = 152, rows = 62) {
    this.cols = cols;
    this.rows = rows;
    this.buf = new Float32Array(cols * rows);
    this.accentBuf = new Float32Array(cols * rows);
    this.specPeaks = new Float32Array(28);
    this.initBubbles();
  }

  public resize(cols: number, rows: number): void {
    if (cols === this.cols && rows === this.rows) return;
    this.cols = cols;
    this.rows = rows;
    this.buf = new Float32Array(cols * rows);
    this.accentBuf = new Float32Array(cols * rows);
    this.initBubbles();
  }

  private initBubbles(): void {
    this.bubbles = [];
    for (let i = 0; i < 16; i += 1) {
      this.bubbles.push({
        x: Math.random() * this.cols,
        y: this.rows * (0.55 + Math.random() * 0.45),
        speed: 4 + Math.random() * 7,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public triggerRipple(normX: number, normY: number): void {
    const cx = normX * this.cols;
    const cy = normY * this.rows;
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const spd = 12 + Math.random() * 18;
      this.splashes.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 6,
        life: 0.75 + Math.random() * 0.35,
      });
    }
  }

  private decay(factor: number): void {
    const n = this.buf.length;
    for (let i = 0; i < n; i += 1) {
      this.buf[i] *= factor;
      if (this.buf[i] < 0.015) this.buf[i] = 0;
      this.accentBuf[i] *= factor * 0.94;
      if (this.accentBuf[i] < 0.015) this.accentBuf[i] = 0;
    }
  }

  private setPx(x: number, y: number, intensity: number, accent = 0): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.cols || iy < 0 || iy >= this.rows) return;
    const idx = iy * this.cols + ix;
    if (intensity > this.buf[idx]) this.buf[idx] = Math.min(1, intensity);
    if (accent > this.accentBuf[idx]) this.accentBuf[idx] = Math.min(1, accent);
  }

  private drawDisc(cx: number, cy: number, r: number, intensity: number, accent = 0): void {
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 <= r2) {
          const edge = 1 - Math.sqrt(d2) / Math.max(0.5, r + 0.4);
          this.setPx(x, y, intensity * (0.58 + 0.42 * edge), accent);
        }
      }
    }
  }

  private drawLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    intensity: number,
    accent = 0,
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      this.setPx(x0 + dx * t, y0 + dy * t, intensity, accent);
    }
  }

  private drawMiniText(
    text: string,
    x: number,
    y: number,
    intensity: number,
    accent = 0,
    scale = 1,
  ): void {
    let cx = x;
    const upper = text.toUpperCase();
    for (let i = 0; i < upper.length; i += 1) {
      const glyph = MINI_FONT[upper[i]] ?? MINI_FONT[' '];
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          if (glyph[r][c] === '1') {
            for (let sy = 0; sy < scale; sy += 1) {
              for (let sx = 0; sx < scale; sx += 1) {
                this.setPx(cx + c * scale + sx, y + r * scale + sy, intensity, accent);
              }
            }
          }
        }
      }
      cx += 4 * scale;
    }
  }

  // -------------------------------------------------------------------------
  // MODE 1: THE LEGENDARY PIONEER DEH-P6400 SWIMMING DOLPHINS!!
  // -------------------------------------------------------------------------
  private renderDolphins(t: number, dt: number, telemetry: AudioTelemetry): void {
    this.decay(0.68);
    const W = this.cols;
    const H = this.rows;
    const seaY = H * 0.56;
    const bassLift = telemetry.bassEnergy * 2.4;

    // 1. Distant sky horizon shimmer & crescent moon
    const moonX = W * 0.84;
    const moonY = H * 0.17;
    for (let dy = -6; dy <= 6; dy += 1) {
      for (let dx = -6; dx <= 6; dx += 1) {
        const d1 = Math.hypot(dx, dy);
        const d2 = Math.hypot(dx - 2.6, dy + 1.2);
        if (d1 <= 5.4 && d2 >= 4.4) {
          this.setPx(moonX + dx, moonY + dy, 0.72);
        }
      }
    }

    // Subtle twinkling OEL starlight above ocean
    for (let s = 0; s < 14; s += 1) {
      const sx = ((s * 37.3 + 11) % (W - 8)) + 4;
      const sy = ((s * 13.7 + 4) % (seaY - 12)) + 3;
      const tw = 0.25 + 0.45 * Math.max(0, Math.sin(t * 2.2 + s * 1.9));
      this.setPx(sx, sy, tw);
    }

    // 2. Background & foreground animated ocean waves (classic Pioneer layered scanline waves)
    const getWaveY = (x: number, layer: number) => {
      const freq = layer === 0 ? 0.055 : 0.085;
      const spd = layer === 0 ? 2.1 : 3.2;
      const amp = (layer === 0 ? 2.1 : 2.9) + bassLift * (layer === 0 ? 0.35 : 0.65);
      return seaY + (layer === 0 ? -2.5 : 1.5) + Math.sin(x * freq - t * spd + layer * 1.7) * amp;
    };

    for (let x = 0; x < W; x += 1) {
      const wyBack = getWaveY(x, 0);
      this.setPx(x, wyBack, 0.36);
      // Underwater faint depth shimmer bands
      for (let row = Math.ceil(wyBack) + 3; row < H; row += 4) {
        const shimmer = 0.12 + 0.12 * Math.sin(x * 0.14 + t * 2.6 + row * 0.7);
        if (shimmer > 0.17) this.setPx(x, row, shimmer);
      }
    }

    // 3. Rising underwater bubbles
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      const bx = b.x + Math.sin(t * 3 + b.phase) * 1.4;
      const surface = getWaveY(bx, 1);
      if (b.y < surface + 1) {
        b.y = H - 1;
        b.x = Math.random() * W;
      }
      this.setPx(bx, b.y, 0.55);
    }

    // 4. Three articulated leaping dolphins (back-to-front depth order)
    const dolphins = [
      { scale: 0.62, speed: 0.22, phase: 0.64, yBias: -4, amp: H * 0.25, bright: 0.66 },
      { scale: 0.82, speed: 0.27, phase: 0.28, yBias: -2, amp: H * 0.33, bright: 0.86 },
      { scale: 1.08, speed: 0.31, phase: 0.04, yBias: 1, amp: H * 0.39, bright: 1.0 },
    ];

    dolphins.forEach((d, idx) => {
      const progress = (t * d.speed + d.phase) % 1;
      const cx = -24 + progress * (W + 48);
      // High graceful double-leap arc above the ocean surface
      const leapAngle = progress * Math.PI * 2.0;
      const cy = seaY + d.yBias - Math.sin(leapAngle) * d.amp;
      // Tangent angle of leap trajectory
      const dxDt = W + 48;
      const dyDt = -Math.cos(leapAngle) * Math.PI * 2.0 * d.amp;
      const heading = Math.atan2(dyDt, dxDt);

      // Detect water breach/dive to spawn authentic pixel water splashes!
      const isAbove = cy < seaY - 1;
      if (isAbove !== this.prevDolphinAbove[idx] && cx > 4 && cx < W - 4) {
        for (let p = 0; p < 10; p += 1) {
          this.splashes.push({
            x: cx + (Math.random() - 0.5) * 7,
            y: seaY,
            vx: (Math.random() - 0.5) * 26 + 5,
            vy: -(12 + Math.random() * 19) * d.scale,
            life: 0.58 + Math.random() * 0.35,
          });
        }
      }
      this.prevDolphinAbove[idx] = isAbove;

      this.drawSculptedDolphin(cx, cy, heading, d.scale, t * 8.2 + idx * 2, d.bright);
    });

    // 5. Foreground crisp bright ocean wave crest over diving dolphins
    for (let x = 0; x < W; x += 1) {
      const wyFront = getWaveY(x, 1);
      this.setPx(x, wyFront, 0.92);
      this.setPx(x, wyFront + 1, 0.48);
      if (Math.sin(x * 0.22 - t * 4.5) > 0.78) {
        this.setPx(x, wyFront - 1, 0.8);
      }
    }

    // 6. Water splash droplets with gravity
    for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
      const sp = this.splashes[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 42 * dt;
      sp.life -= dt;
      if (sp.life <= 0 || sp.y > H) {
        this.splashes.splice(i, 1);
      } else {
        this.setPx(sp.x, sp.y, Math.min(1, sp.life * 1.45));
      }
    }
  }

  private drawSculptedDolphin(
    cx: number,
    cy: number,
    heading: number,
    scale: number,
    swimPhase: number,
    bright: number,
  ): void {
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    const toWorld = (lx: number, ly: number) => ({
      x: cx + (lx * cos - ly * sin) * scale,
      y: cy + (lx * sin + ly * cos) * scale,
    });

    // Articulated spine from elongated bottle-nose beak (+15) to narrow tail peduncle (-15)
    const bodySamples = 24;
    for (let i = 0; i <= bodySamples; i += 1) {
      const u = i / bodySamples; // 0 = snout tip, 1 = tail hub
      const lx = 15.0 - u * 30.0;
      // Sleek parabolic torso curve + gentle tail undulation
      const flex = u * u * Math.sin(swimPhase) * 2.5;
      const arch = -Math.sin(u * Math.PI) * 2.1;
      const ly = arch + flex;

      // Iconic Pioneer dolphin silhouette: crisp narrow beak -> rounded melon -> streamlined torso -> slender tail
      let radius = 0.65;
      if (u < 0.14) {
        radius = 0.55 + u * 2.4; // Narrow bottle-nose beak
      } else if (u < 0.25) {
        radius = 0.95 + ((u - 0.14) / 0.11) * 2.35; // Forehead melon
      } else if (u < 0.48) {
        radius = 3.3 + Math.sin(((u - 0.25) / 0.23) * Math.PI) * 0.65; // Chest/dorsal torso
      } else {
        radius = 3.35 * Math.pow(1 - (u - 0.48) / 0.56, 1.28); // Sleek tail taper
      }
      radius = Math.max(0.55, radius) * scale;

      const p = toWorld(lx, ly);
      this.drawDisc(p.x, p.y, radius, bright * (u < 0.55 ? 0.94 : 0.84));

      // Crisp ice-white dorsal ridge specular highlight
      const rim = toWorld(lx, ly - (radius * 0.62) / scale);
      this.setPx(rim.x, rim.y, Math.min(1, bright * 1.15));
    }

    // Iconic swept sickle-shaped dorsal fin
    const finFront = toWorld(2.2, -3.5);
    const finBack = toWorld(-3.6, -2.9);
    const finTip = toWorld(-5.6, -8.2);
    const finMid = toWorld(-2.4, -5.2);
    this.drawLine(finFront.x, finFront.y, finTip.x, finTip.y, bright);
    this.drawLine(finBack.x, finBack.y, finTip.x, finTip.y, bright * 0.92);
    this.drawDisc(finMid.x, finMid.y, 1.55 * scale, bright * 0.94);

    // Swept pectoral flipper
    const pecBase = toWorld(3.4, 2.3);
    const pecTip = toWorld(-2.4, 7.0);
    const pecMid = toWorld(0.6, 5.2);
    this.drawLine(pecBase.x, pecBase.y, pecTip.x, pecTip.y, bright * 0.92);
    this.drawLine(pecBase.x, pecBase.y, pecMid.x, pecMid.y, bright * 0.88);
    this.drawLine(pecMid.x, pecMid.y, pecTip.x, pecTip.y, bright * 0.85);

    // Sculpted forked crescent tail flukes
    const tailWag = Math.sin(swimPhase) * 2.8;
    const tailHub = toWorld(-14.6, tailWag);
    const flukeTop = toWorld(-19.5, tailWag - 5.2);
    const flukeBot = toWorld(-19.0, tailWag + 4.4);
    const flukeNotch = toWorld(-16.8, tailWag - 0.2);
    this.drawLine(tailHub.x, tailHub.y, flukeTop.x, flukeTop.y, bright);
    this.drawLine(tailHub.x, tailHub.y, flukeBot.x, flukeBot.y, bright);
    this.drawLine(flukeTop.x, flukeTop.y, flukeNotch.x, flukeNotch.y, bright * 0.85);
    this.drawLine(flukeBot.x, flukeBot.y, flukeNotch.x, flukeNotch.y, bright * 0.85);
  }

  // -------------------------------------------------------------------------
  // MODE 2: PIONEER 24-BAND SEGMENTED SPECTRUM ANALYZER WITH PEAK HOLD
  // -------------------------------------------------------------------------
  private renderSpectrum(dt: number, telemetry: AudioTelemetry): void {
    this.decay(0.55);
    const W = this.cols;
    const H = this.rows;
    const bands = 24;
    const marginX = 6;
    const usableW = W - marginX * 2;
    const colStride = usableW / bands;
    const barW = Math.max(2, Math.floor(colStride - 1.6));
    const baseLine = H - 8;
    const maxBarH = H - 15;

    // Horizon grid ticks & dB baseline
    for (let x = marginX; x < W - marginX; x += 2) {
      this.setPx(x, baseLine + 1, 0.42);
    }

    for (let b = 0; b < bands; b += 1) {
      const val = telemetry.bands[b] ?? 0.1;
      const barH = Math.round(val * maxBarH);
      if (val >= this.specPeaks[b]) {
        this.specPeaks[b] = val;
      } else {
        this.specPeaks[b] = Math.max(val, this.specPeaks[b] - dt * 0.42);
      }

      const bx = Math.floor(marginX + b * colStride);
      // Draw discrete horizontal phosphor slices (every 2px for authentic VFD bar look)
      for (let py = 0; py < barH; py += 2) {
        const y = baseLine - py;
        const ratio = py / maxBarH;
        const accent = ratio > 0.78 ? 1 : ratio > 0.65 ? 0.55 : 0;
        for (let px = 0; px < barW; px += 1) {
          this.setPx(bx + px, y, 0.92, accent);
        }
      }

      // Subtle floor reflection under baseline
      const reflH = Math.min(5, Math.floor(barH * 0.16));
      for (let py = 2; py <= reflH + 1; py += 2) {
        for (let px = 0; px < barW; px += 1) {
          this.setPx(bx + px, baseLine + py, 0.28);
        }
      }

      // Hanging Peak-Hold Cap
      const peakY = baseLine - Math.round(this.specPeaks[b] * maxBarH) - 1;
      const peakAccent = this.specPeaks[b] > 0.72 ? 1 : 0;
      for (let px = 0; px < barW; px += 1) {
        this.setPx(bx + px, peakY, 1.0, peakAccent);
      }
    }

    this.drawMiniText('SPEC 24B', 4, 3, 0.72);
    this.drawMiniText(telemetry.isLiveAudio ? 'LIVE FFT' : 'DSP SYNC', W - 35, 3, 0.72);
  }

  // -------------------------------------------------------------------------
  // MODE 3: PIONEER DEH-P6400 DUAL ANALOG NEEDLE VU METERS
  // -------------------------------------------------------------------------
  private renderVuMeters(dt: number, telemetry: AudioTelemetry): void {
    this.decay(0.6);
    const W = this.cols;
    const H = this.rows;

    // Spring-ballistic needle physics with realistic asymmetric stereo dynamics
    const stepNeedle = (val: number, vel: number, target: number) => {
      const accel = (target - val) * 74 - vel * 9.2;
      const nextVel = vel + accel * dt;
      const nextVal = Math.max(0.05, Math.min(1.04, val + nextVel * dt));
      return { val: nextVal, vel: nextVel };
    };

    const stereoTargetL = Math.min(1.0, telemetry.leftLevel * 1.18 + telemetry.bassEnergy * 0.22);
    const stereoTargetR = Math.min(1.0, telemetry.rightLevel * 1.14 + (telemetry.bands[12] ?? 0.2) * 0.26);
    const nextL = stepNeedle(this.vuLeft, this.vuLeftVel, stereoTargetL);
    const nextR = stepNeedle(this.vuRight, this.vuRightVel, stereoTargetR);
    this.vuLeft = nextL.val;
    this.vuLeftVel = nextL.vel;
    this.vuRight = nextR.val;
    this.vuRightVel = nextR.vel;

    // 100% aspect-ratio-safe dual gauge layout: divide matrix cleanly into two exact boxes
    const margin = 2;
    const gap = 3;
    const boxW = Math.floor((W - margin * 2 - gap) * 0.5);
    const boxH = H - margin * 2;
    const topY = margin;
    const botY = H - margin - 1;

    const drawGauge = (leftX: number, level: number, label: string) => {
      const rightX = leftX + boxW - 1;
      const cx = leftX + (boxW - 1) * 0.5;
      const cy = botY - 5;

      // Crisp double-cornered outer meter box
      this.drawLine(leftX, topY, rightX, topY, 0.36);
      this.drawLine(leftX, botY, rightX, botY, 0.36);
      this.drawLine(leftX, topY, leftX, botY, 0.36);
      this.drawLine(rightX, topY, rightX, botY, 0.36);

      // Guaranteed non-overlapping header row inside the box
      const headerY = topY + 3;
      this.drawMiniText(`VU-${label}`, leftX + 3, headerY, 0.88);
      const isPeak = level > 0.76;
      if (boxW >= 46) {
        this.drawMiniText('PEAK', rightX - 18, headerY, isPeak ? 1 : 0.2, isPeak ? 1 : 0);
      } else {
        this.drawMiniText('PK', rightX - 10, headerY, isPeak ? 1 : 0.2, isPeak ? 1 : 0);
      }

      // Compute maximum radius bounded strictly by BOTH box width and remaining vertical height below header
      const startAng = -Math.PI * 0.78;
      const endAng = -Math.PI * 0.22;
      const horizReach = Math.abs(Math.cos(startAng)); // ~0.77
      const headerClearance = 13;
      const maxRByW = (boxW * 0.5 - 6) / horizReach;
      const maxRByH = (cy - (topY + headerClearance));
      const radius = Math.max(10, Math.min(maxRByW, maxRByH));

      // Curved dB arc ticks + subtle inner arc
      const ticks = Math.max(16, Math.min(32, Math.round(radius * 0.85)));
      for (let i = 0; i <= ticks; i += 1) {
        const u = i / ticks;
        const a = startAng + u * (endAng - startAng);
        const isRed = u >= 0.74;
        const ax = cx + Math.cos(a) * radius;
        const ay = cy + Math.sin(a) * radius;
        this.setPx(ax, ay, isRed ? 0.98 : 0.76, isRed ? 1 : 0);

        if (radius >= 20 && i % 2 === 0) {
          this.setPx(cx + Math.cos(a) * (radius - 5), cy + Math.sin(a) * (radius - 5), 0.22);
        }

        if (i % 4 === 0) {
          const tickLen = radius >= 22 ? 4 : 2.8;
          const ix = cx + Math.cos(a) * (radius - tickLen);
          const iy = cy + Math.sin(a) * (radius - tickLen);
          this.drawLine(ax, ay, ix, iy, isRed ? 1 : 0.88, isRed ? 1 : 0);
        }
      }

      // Redline outer double arc
      const redStart = Math.floor(ticks * 0.75);
      for (let i = redStart; i <= ticks; i += 1) {
        const u = i / ticks;
        const a = startAng + u * (endAng - startAng);
        this.setPx(cx + Math.cos(a) * (radius + 2), cy + Math.sin(a) * (radius + 2), 0.95, 1);
      }

      // Responsive dB scale numerals placed safely inside margins (never collide with header, box walls, or needle)
      if (boxW >= 62 && boxH >= 44) {
        const labelY = Math.min(botY - 8, Math.round(cy - radius * 0.34));
        this.drawMiniText('-20', leftX + 4, labelY, 0.56);
        this.drawMiniText('+3', rightX - 10, labelY, 0.88, 1);
        const zeroY = Math.round(cy - radius - 6);
        if (zeroY >= topY + 9) {
          const zeroX = Math.round(cx + Math.cos(startAng + 0.74 * (endAng - startAng)) * radius) - 2;
          this.drawMiniText('0', zeroX, zeroY, 0.78);
        }
      }

      // Ballistic analog needle + pivot hub
      const clamped = Math.max(0, Math.min(1, level));
      const needleAng = startAng + clamped * (endAng - startAng);
      const nx = cx + Math.cos(needleAng) * (radius - 1.5);
      const ny = cy + Math.sin(needleAng) * (radius - 1.5);
      this.drawLine(cx, cy, nx, ny, 1.0, isPeak ? 0.9 : 0);
      if (radius >= 22) {
        this.drawLine(cx + 0.6, cy, nx, ny, 0.58, isPeak ? 0.6 : 0);
      }
      this.drawDisc(cx, cy, Math.min(3, Math.max(2, radius * 0.09)), 0.96);
    };

    drawGauge(margin, this.vuLeft, 'L');
    drawGauge(margin + boxW + gap, this.vuRight, 'R');
  }

  // -------------------------------------------------------------------------
  // MODE 4: PIONEER DEH-P6400 3D WIREFRAME CUBES OVER PERSPECTIVE GRID
  // -------------------------------------------------------------------------
  private render3DCubes(t: number, telemetry: AudioTelemetry): void {
    this.decay(0.62);
    const W = this.cols;
    const H = this.rows;
    const horizonY = H * 0.44;

    // 1. Infinite scrolling perspective grid floor
    const gridScroll = (t * 2.2) % 1;
    for (let z = 0; z < 7; z += 1) {
      const depth = (z + (1 - gridScroll)) / 7;
      const y = horizonY + Math.pow(depth, 1.85) * (H - horizonY - 1);
      this.drawLine(0, y, W - 1, y, 0.16 + depth * 0.42);
    }
    for (let gx = -8; gx <= 8; gx += 1) {
      const topX = W * 0.5 + gx * 8;
      const botX = W * 0.5 + gx * 36;
      this.drawLine(topX, horizonY, botX, H - 1, 0.34);
    }

    // 2. Helper to project & draw a 3D rotating cube
    const drawCube = (
      centerX: number,
      centerY: number,
      size: number,
      rx: number,
      ry: number,
      rz: number,
      bright: number,
      accent = 0,
    ) => {
      const verts: [number, number, number][] = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      ];
      const edges: [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];

      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const cosY = Math.cos(ry), sinY = Math.sin(ry);
      const cosZ = Math.cos(rz), sinZ = Math.sin(rz);

      const projected = verts.map(([vx, vy, vz]) => {
        // Rotate Y
        const x1 = vx * cosY + vz * sinY;
        const z1 = -vx * sinY + vz * cosY;
        // Rotate X
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        // Rotate Z
        const x3 = x1 * cosZ - y2 * sinZ;
        const y3 = x1 * sinZ + y2 * cosZ;

        const fov = 3.6;
        const scale = (fov / (fov + z2 + 2.2)) * size;
        return {
          x: centerX + x3 * scale,
          y: centerY + y3 * scale,
          depth: (1.5 - z2) / 3,
        };
      });

      for (const [a, b] of edges) {
        const pa = projected[a];
        const pb = projected[b];
        const intensity = Math.max(0.35, Math.min(1, bright * (0.55 + ((pa.depth + pb.depth) * 0.4))));
        this.drawLine(pa.x, pa.y, pb.x, pb.y, intensity, accent);
      }

      for (const p of projected) {
        this.setPx(p.x, p.y, 1, accent);
      }
    };

    const pulse = 1 + telemetry.bassEnergy * 0.26;
    const baseSize = Math.min(W, H) * 0.34 * pulse;
    // Center primary nested cubes
    drawCube(W * 0.5, H * 0.46, baseSize, t * 1.1, t * 1.5, t * 0.5, 1.0);
    drawCube(W * 0.5, H * 0.46, baseSize * 0.48, -t * 1.8, -t * 1.3, t * 0.9, 0.95, 0.7);
    // Flanking smaller rotating cubes
    drawCube(W * 0.19, H * 0.36 + Math.sin(t * 2) * 3, baseSize * 0.46, t * 1.6, -t * 1.2, 0.4, 0.75);
    drawCube(W * 0.81, H * 0.36 + Math.cos(t * 2) * 3, baseSize * 0.46, -t * 1.4, t * 1.7, -0.3, 0.75);
  }

  // -------------------------------------------------------------------------
  // MODE 5: PIONEER DEH-P6400 FORMULA 1 TURBO CIRCUIT
  // -------------------------------------------------------------------------
  private renderF1Race(t: number, telemetry: AudioTelemetry): void {
    this.decay(0.58);
    const W = this.cols;
    const H = this.rows;
    const horizonY = Math.floor(H * 0.34);
    const curve = Math.sin(t * 0.85) * 0.85 + Math.cos(t * 0.37) * 0.35;
    const speed = 14 + telemetry.bassEnergy * 10;

    // Sky horizon & distant mountains / speed stars
    this.drawLine(0, horizonY, W - 1, horizonY, 0.45);
    for (let i = 0; i < 16; i += 1) {
      const mx = ((i * 19 - t * 6 * curve) % (W + 20) + (W + 20)) % (W + 20) - 10;
      const mh = 4 + (i % 4) * 2.5;
      this.drawLine(mx - 8, horizonY, mx, horizonY - mh, 0.35);
      this.drawLine(mx, horizonY - mh, mx + 8, horizonY, 0.35);
    }

    // Perspective curving road & striped kerbs
    for (let y = horizonY + 1; y < H; y += 1) {
      const p = (y - horizonY) / (H - horizonY); // 0=horizon, 1=bottom
      const z = 1 / Math.max(0.06, p);
      const roadHalf = 4 + p * (W * 0.42);
      const roadCenter = W * 0.5 + curve * Math.pow(1 - p, 2) * (W * 0.34);
      const stripe = Math.floor(z * 1.15 - t * speed) % 2 === 0;

      const leftEdge = roadCenter - roadHalf;
      const rightEdge = roadCenter + roadHalf;

      // Striped kerbs
      const kerbW = Math.max(1, p * 4.5);
      for (let k = 0; k <= kerbW; k += 1) {
        this.setPx(leftEdge - k, y, stripe ? 0.92 : 0.3, stripe ? 0.8 : 0);
        this.setPx(rightEdge + k, y, stripe ? 0.92 : 0.3, stripe ? 0.8 : 0);
      }

      // Dashed center line
      if (stripe) {
        this.setPx(roadCenter, y, 0.72);
      }
    }

    // Pixel-art rear view of F1 racecar weaving smoothly into corners
    const carX = W * 0.5 - curve * 8 + Math.sin(t * 3.1) * 2;
    const carY = H - 10;

    // Wide rear tires
    for (let dy = -3; dy <= 4; dy += 1) {
      for (let dx = -12; dx <= -7; dx += 1) this.setPx(carX + dx, carY + dy, 0.78);
      for (let dx = 7; dx <= 12; dx += 1) this.setPx(carX + dx, carY + dy, 0.78);
    }
    // Rear wing
    for (let dx = -11; dx <= 11; dx += 1) {
      this.setPx(carX + dx, carY - 6, 1.0);
      this.setPx(carX + dx, carY - 5, 0.85);
    }
    // Wing endplates
    this.drawLine(carX - 11, carY - 7, carX - 11, carY - 2, 0.9);
    this.drawLine(carX + 11, carY - 7, carX + 11, carY - 2, 0.9);
    // Fuselage & cockpit helmet
    for (let dy = -3; dy <= 3; dy += 1) {
      for (let dx = -5; dx <= 5; dx += 1) {
        this.setPx(carX + dx, carY + dy, 0.92);
      }
    }
    this.drawDisc(carX, carY - 8, 2.1, 0.95);
    // Blinking red F1 rain-light + twin exhaust spark
    const rainBlink = Math.sin(t * 18) > 0 ? 1 : 0.4;
    this.setPx(carX, carY + 1, 1, rainBlink);
    this.setPx(carX - 1, carY + 1, 0.8, rainBlink);
    this.setPx(carX + 1, carY + 1, 0.8, rainBlink);

    // Top RPM Telemetry bar cleanly anchored near top margin
    const rpmY = 4;
    const rpmRatio = Math.min(1, 0.55 + telemetry.bassEnergy * 0.42 + 0.08 * Math.sin(t * 6));
    const maxRpmBars = Math.max(10, Math.min(28, Math.floor((W - 44) / 3)));
    const rpmBars = Math.floor(rpmRatio * maxRpmBars);
    this.drawMiniText('RPM', 4, rpmY, 0.85);
    for (let i = 0; i < maxRpmBars; i += 1) {
      const rx = 19 + i * 3;
      const isHot = i >= Math.floor(maxRpmBars * 0.76);
      const lit = i < rpmBars;
      this.setPx(rx, rpmY + 1, lit ? 0.95 : 0.14, lit && isHot ? 1 : 0);
      this.setPx(rx + 1, rpmY + 1, lit ? 0.95 : 0.14, lit && isHot ? 1 : 0);
      this.setPx(rx, rpmY + 2, lit ? 0.95 : 0.14, lit && isHot ? 1 : 0);
      this.setPx(rx + 1, rpmY + 2, lit ? 0.95 : 0.14, lit && isHot ? 1 : 0);
    }
    const kmh = Math.round(248 + rpmRatio * 74);
    this.drawMiniText(`${kmh}`, W - 16, rpmY, 0.95);
  }

  // -------------------------------------------------------------------------
  // MODE 6: PIONEER ENTERTAINMENT PENDULUM CLOCK
  // -------------------------------------------------------------------------
  private renderClock(t: number): void {
    this.decay(0.76);
    const W = this.cols;
    const H = this.rows;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const timeStr = `${hh}:${mm}:${ss}`;

    // Large crisp dot-matrix clock readout centered at top
    const scale = W > 180 ? 3 : 2;
    const totalW = timeStr.length * 4 * scale - scale;
    const startX = Math.floor((W - totalW) * 0.5);
    this.drawMiniText(timeStr, startX, 8, 1.0, 0, scale);

    // Decorative horizon divider
    const divY = 8 + 5 * scale + 5;
    this.drawLine(10, divY, W - 11, divY, 0.35);

    // Classic Pioneer swinging OEL pendulum with phosphor afterglow arc
    const pivotX = W * 0.5;
    const pivotY = divY + 1;
    const armLen = Math.max(14, H - pivotY - 8);
    const swing = Math.sin(t * Math.PI) * 0.72;
    const bobX = pivotX + Math.sin(swing) * armLen;
    const bobY = pivotY + Math.cos(swing) * armLen;

    // Guide arc dots
    for (let i = -8; i <= 8; i += 1) {
      const a = (i / 8) * 0.78;
      this.setPx(pivotX + Math.sin(a) * (armLen + 4), pivotY + Math.cos(a) * (armLen + 4), i === 0 ? 0.85 : 0.28);
    }

    this.drawLine(pivotX, pivotY, bobX, bobY, 0.78);
    this.drawDisc(bobX, bobY, 3.2, 1.0, Math.abs(swing) < 0.08 ? 0.9 : 0);
  }

  // -------------------------------------------------------------------------
  // MASTER STEP + HIGH-DPI CANVAS RASTERIZATION
  // -------------------------------------------------------------------------
  public renderToCanvas(
    ctx: CanvasRenderingContext2D,
    cssW: number,
    cssH: number,
    nowMs: number,
    dt: number,
    mode: OelModeId,
    telemetry: AudioTelemetry,
    palette: PhosphorPalette,
    options?: { lampTest?: boolean; bootProgress?: number; reducedMotion?: boolean },
  ): void {
    const t = options?.reducedMotion ? 1.4 : nowMs * 0.001;
    const clampedDt = options?.reducedMotion ? 0 : Math.min(0.05, dt);

    if (options?.lampTest) {
      // Ignition lamp test diagonal phosphor sweep
      const sweep = (options.bootProgress ?? 0.5) * (this.cols + this.rows);
      for (let r = 0; r < this.rows; r += 1) {
        for (let c = 0; c < this.cols; c += 1) {
          const dist = Math.abs(c + r * 1.4 - sweep);
          const idx = r * this.cols + c;
          this.buf[idx] = dist < 24 ? 1 : 0.55;
          this.accentBuf[idx] = dist < 5 ? 0.9 : 0;
        }
      }
    } else {
      switch (mode) {
        case 'dolphin':
          this.renderDolphins(t, clampedDt, telemetry);
          break;
        case 'spectrum':
          this.renderSpectrum(clampedDt, telemetry);
          break;
        case 'vumeter':
          this.renderVuMeters(clampedDt, telemetry);
          break;
        case 'cubes':
          this.render3DCubes(t, telemetry);
          break;
        case 'f1':
          this.renderF1Race(t, telemetry);
          break;
        case 'clock':
          this.renderClock(t);
          break;
      }
    }

    // Fill OEL substrate background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Discrete pixel pitch geometry
    const pitchX = cssW / this.cols;
    const pitchY = cssH / this.rows;
    const gap = Math.min(pitchX, pitchY) > 3.2 ? 0.85 : 0.55;
    const dotW = Math.max(1, pitchX - gap);
    const dotH = Math.max(1, pitchY - gap);

    // 1. Subtle unlit dark-teal phosphor matrix substrate (physical OEL pixel grid!)
    ctx.fillStyle = palette.ghost;
    for (let r = 0; r < this.rows; r += 1) {
      const py = r * pitchY;
      for (let c = 0; c < this.cols; c += 1) {
        ctx.fillRect(c * pitchX, py, dotW, dotH);
      }
    }

    // 2. Illuminated OEL phosphor cells (quantized into authentic 4-level Pioneer OEL shades)
    const rev = palette.reverse;
    for (let r = 0; r < this.rows; r += 1) {
      const py = r * pitchY;
      const rowOffset = r * this.cols;
      for (let c = 0; c < this.cols; c += 1) {
        const val = this.buf[rowOffset + c];
        if (val <= 0.08) continue;
        const acc = this.accentBuf[rowOffset + c];
        const px = c * pitchX;

        if (acc > 0.35) {
          ctx.fillStyle = rev
            ? `rgba(127, 12, 28, ${Math.min(1, val)})`
            : acc > 0.72
              ? `rgba(255, 52, 78, ${Math.min(1, val)})`
              : `rgba(255, 174, 46, ${Math.min(1, val)})`;
        } else if (rev) {
          const alpha = Math.min(1, val * 0.95);
          ctx.fillStyle = `rgba(3, 24, 38, ${alpha})`;
        } else if (val > 0.86) {
          ctx.fillStyle = '#d6ffff'; // Hot ice-white OEL phosphor peak
        } else if (val > 0.58) {
          ctx.fillStyle = '#4af0ff'; // Signature Pioneer DEH-P6400 cyan
        } else if (val > 0.32) {
          ctx.fillStyle = '#14b8e6'; // Mid-tone OEL blue
        } else {
          ctx.fillStyle = 'rgba(18, 138, 186, 0.58)'; // Phosphor afterglow decay
        }

        ctx.fillRect(px, py, dotW, dotH);
      }
    }

    // 3. Soft radial OEL phosphor screen bloom (fast single composite pass!)
    if (!rev) {
      const grad = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.5,
        cssH * 0.08,
        cssW * 0.5,
        cssH * 0.5,
        cssW * 0.65,
      );
      grad.addColorStop(0, 'rgba(64, 232, 255, 0.08)');
      grad.addColorStop(0.65, 'rgba(0, 140, 210, 0.03)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);
    }
  }
}
