/**
 * High-DPI Canvas VFD / Pioneer DEH-P6400 Segmented Display Engine
 * Draws mathematically beveled 7-segment & 14-segment alphanumeric digits,
 * unlit etched-glass ghost traces, multi-phosphor bar meters, annunciator badges,
 * stepped 7-band EQ curves, and 5x7 dot-matrix scrolling RDS marquees.
 */

export interface PhosphorPalette {
  bg: string;
  ghost: string;
  ghostStrong: string;
  cyan: string;
  cyanCore: string;
  cyanGlow: string;
  aqua: string;
  amber: string;
  amberGlow: string;
  red: string;
  redGlow: string;
  reverse: boolean;
}

export function getPhosphorPalette(reverse: boolean): PhosphorPalette {
  if (reverse) {
    // Authentic Pioneer DEH-P6400 Reverse Demo: luminous cyan-ice phosphor background, dark etched active pixels
    return {
      bg: '#43d6ec',
      ghost: 'rgba(12, 62, 82, 0.14)',
      ghostStrong: 'rgba(12, 62, 82, 0.24)',
      cyan: '#041926',
      cyanCore: '#020c14',
      cyanGlow: 'rgba(2, 18, 30, 0.35)',
      aqua: '#062634',
      amber: '#7c2400',
      amberGlow: 'rgba(124, 36, 0, 0.32)',
      red: '#7f0618',
      redGlow: 'rgba(127, 6, 24, 0.35)',
      reverse: true,
    };
  }

  return {
    bg: '#020911',
    ghost: 'rgba(34, 122, 152, 0.14)',
    ghostStrong: 'rgba(42, 146, 178, 0.22)',
    cyan: '#48eeff',
    cyanCore: '#e6ffff',
    cyanGlow: 'rgba(0, 212, 255, 0.78)',
    aqua: '#32ffd2',
    amber: '#ffaa2c',
    amberGlow: 'rgba(255, 166, 36, 0.72)',
    red: '#ff2b4a',
    redGlow: 'rgba(255, 34, 68, 0.78)',
    reverse: false,
  };
}

// ---------------------------------------------------------------------------
// 7-SEGMENT DISPLAY (Clock, Volume, Track Numbers)
// Bit order: 0=A(top), 1=B(tr), 2=C(br), 3=D(bot), 4=E(bl), 5=F(tl), 6=G(mid)
// ---------------------------------------------------------------------------
const SEVEN_SEG_MAP: Record<string, number> = {
  '0': 0b0111111,
  '1': 0b0000110,
  '2': 0b1011011,
  '3': 0b1001111,
  '4': 0b1100110,
  '5': 0b1101101,
  '6': 0b1111101,
  '7': 0b0000111,
  '8': 0b1111111,
  '9': 0b1101111,
  '-': 0b1000000,
  ' ': 0b0000000,
  A: 0b1110111,
  C: 0b0111001,
  E: 0b1111001,
  F: 0b1110001,
  H: 0b1110110,
  L: 0b0111000,
  O: 0b0111111,
  P: 0b1110011,
  S: 0b1101101,
  U: 0b0111110,
};

function drawBeveledHSeg(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  cy: number,
  t: number,
): void {
  const half = t * 0.5;
  const bevel = Math.min(half, (x2 - x1) * 0.22);
  ctx.beginPath();
  ctx.moveTo(x1, cy);
  ctx.lineTo(x1 + bevel, cy - half);
  ctx.lineTo(x2 - bevel, cy - half);
  ctx.lineTo(x2, cy);
  ctx.lineTo(x2 - bevel, cy + half);
  ctx.lineTo(x1 + bevel, cy + half);
  ctx.closePath();
  ctx.fill();
}

function drawBeveledVSeg(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y1: number,
  y2: number,
  t: number,
): void {
  const half = t * 0.5;
  const bevel = Math.min(half, (y2 - y1) * 0.22);
  ctx.beginPath();
  ctx.moveTo(cx, y1);
  ctx.lineTo(cx + half, y1 + bevel);
  ctx.lineTo(cx + half, y2 - bevel);
  ctx.lineTo(cx, y2);
  ctx.lineTo(cx - half, y2 - bevel);
  ctx.lineTo(cx - half, y1 + bevel);
  ctx.closePath();
  ctx.fill();
}

export function draw7SegChar(
  ctx: CanvasRenderingContext2D,
  char: string,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: PhosphorPalette,
  options?: { color?: string; glow?: string; lampTest?: boolean },
): void {
  const mask = options?.lampTest ? 0b1111111 : (SEVEN_SEG_MAP[char.toUpperCase()] ?? 0);
  const t = Math.max(2, Math.min(w * 0.21, h * 0.125));
  const pad = t * 0.65;
  const midY = y + h * 0.5;
  const xL = x + t * 0.5;
  const xR = x + w - t * 0.5;
  const yT = y + t * 0.5;
  const yB = y + h - t * 0.5;
  const gap = t * 0.32;

  const drawPass = (activeMask: number, fill: string, shadowColor: string, shadowBlur: number) => {
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.transform(1, 0, -0.11, 1, 0, 0); // Classic -6.3 deg VFD slant
    ctx.translate(-(x + w * 0.5), -(y + h * 0.5));
    ctx.fillStyle = fill;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;

    if (activeMask & 1) drawBeveledHSeg(ctx, xL + gap, xR - gap, yT, t);
    if (activeMask & 2) drawBeveledVSeg(ctx, xR, yT + gap, midY - gap, t);
    if (activeMask & 4) drawBeveledVSeg(ctx, xR, midY + gap, yB - gap, t);
    if (activeMask & 8) drawBeveledHSeg(ctx, xL + gap, xR - gap, yB, t);
    if (activeMask & 16) drawBeveledVSeg(ctx, xL, midY + gap, yB - gap, t);
    if (activeMask & 32) drawBeveledVSeg(ctx, xL, yT + gap, midY - gap, t);
    if (activeMask & 64) drawBeveledHSeg(ctx, xL + pad * 0.4, xR - pad * 0.4, midY, t);
    ctx.restore();
  };

  // Ghost unlit segments etched on glass
  drawPass(0b1111111, palette.ghost, 'transparent', 0);

  if (mask !== 0) {
    const color = options?.color ?? palette.cyan;
    const glow = options?.glow ?? palette.cyanGlow;
    drawPass(mask, color, glow, palette.reverse ? 2 : 9);
    if (!palette.reverse) {
      drawPass(mask, palette.cyanCore, 'transparent', 0);
    }
  }
}

export function draw7SegString(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  digitW: number,
  digitH: number,
  palette: PhosphorPalette,
  options?: {
    spacing?: number;
    color?: string;
    glow?: string;
    lampTest?: boolean;
    colonBlink?: boolean;
  },
): number {
  const spacing = options?.spacing ?? digitW * 0.28;
  let cursor = x;
  const color = options?.color ?? palette.cyan;
  const glow = options?.glow ?? palette.cyanGlow;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === ':') {
      const dotR = Math.max(1.5, digitH * 0.068);
      const cx = cursor + dotR * 1.4;
      const lit = options?.lampTest || options?.colonBlink !== false;
      ctx.save();
      ctx.fillStyle = palette.ghost;
      ctx.fillRect(cx - dotR, y + digitH * 0.28 - dotR, dotR * 2, dotR * 2);
      ctx.fillRect(cx - dotR - 1, y + digitH * 0.68 - dotR, dotR * 2, dotR * 2);
      if (lit) {
        ctx.fillStyle = color;
        ctx.shadowColor = glow;
        ctx.shadowBlur = palette.reverse ? 1 : 8;
        ctx.fillRect(cx - dotR, y + digitH * 0.28 - dotR, dotR * 2, dotR * 2);
        ctx.fillRect(cx - dotR - 1, y + digitH * 0.68 - dotR, dotR * 2, dotR * 2);
      }
      ctx.restore();
      cursor += dotR * 4.2;
      continue;
    }

    if (ch === '.') {
      const dotR = Math.max(1.6, digitH * 0.072);
      const cx = cursor + dotR * 0.8;
      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = glow;
      ctx.shadowBlur = palette.reverse ? 1 : 8;
      ctx.fillRect(cx - dotR, y + digitH - dotR * 2.1, dotR * 2, dotR * 2);
      ctx.restore();
      cursor += dotR * 3.1;
      continue;
    }

    draw7SegChar(ctx, ch, cursor, y, digitW, digitH, palette, options);
    cursor += digitW + spacing;
  }

  return cursor;
}

// ---------------------------------------------------------------------------
// 14-SEGMENT STARBURST DISPLAY (Main Pioneer Frequency / Channel / Track Readout)
// Bit mapping:
// 0:A(top), 1:B(tr), 2:C(br), 3:D(bot), 4:E(bl), 5:F(tl),
// 6:G1(midL), 7:G2(midR), 8:H(diagTL), 9:I(vertTop), 10:J(diagTR),
// 11:K(diagBL), 12:L(vertBot), 13:M(diagBR)
// ---------------------------------------------------------------------------
const S14 = {
  A: 1 << 0,
  B: 1 << 1,
  C: 1 << 2,
  D: 1 << 3,
  E: 1 << 4,
  F: 1 << 5,
  G1: 1 << 6,
  G2: 1 << 7,
  H: 1 << 8,
  I: 1 << 9,
  J: 1 << 10,
  K: 1 << 11,
  L: 1 << 12,
  M: 1 << 13,
};

const FOURTEEN_SEG_MAP: Record<string, number> = {
  ' ': 0,
  '0': S14.A | S14.B | S14.C | S14.D | S14.E | S14.F | S14.J | S14.K,
  '1': S14.B | S14.C | S14.J,
  '2': S14.A | S14.B | S14.G2 | S14.G1 | S14.E | S14.D,
  '3': S14.A | S14.B | S14.G2 | S14.C | S14.D,
  '4': S14.F | S14.G1 | S14.G2 | S14.B | S14.C,
  '5': S14.A | S14.F | S14.G1 | S14.M | S14.D,
  '6': S14.A | S14.F | S14.E | S14.D | S14.C | S14.G1 | S14.G2,
  '7': S14.A | S14.J | S14.L,
  '8': S14.A | S14.B | S14.C | S14.D | S14.E | S14.F | S14.G1 | S14.G2,
  '9': S14.A | S14.B | S14.C | S14.D | S14.F | S14.G1 | S14.G2,
  A: S14.A | S14.B | S14.C | S14.E | S14.F | S14.G1 | S14.G2,
  B: S14.A | S14.B | S14.C | S14.D | S14.I | S14.L | S14.G2,
  C: S14.A | S14.D | S14.E | S14.F,
  D: S14.A | S14.B | S14.C | S14.D | S14.I | S14.L,
  E: S14.A | S14.D | S14.E | S14.F | S14.G1,
  F: S14.A | S14.E | S14.F | S14.G1,
  G: S14.A | S14.C | S14.D | S14.E | S14.F | S14.G2,
  H: S14.B | S14.C | S14.E | S14.F | S14.G1 | S14.G2,
  I: S14.A | S14.D | S14.I | S14.L,
  J: S14.B | S14.C | S14.D | S14.E,
  K: S14.E | S14.F | S14.G1 | S14.J | S14.M,
  L: S14.D | S14.E | S14.F,
  M: S14.B | S14.C | S14.E | S14.F | S14.H | S14.J,
  N: S14.B | S14.C | S14.E | S14.F | S14.H | S14.M,
  O: S14.A | S14.B | S14.C | S14.D | S14.E | S14.F,
  P: S14.A | S14.B | S14.E | S14.F | S14.G1 | S14.G2,
  Q: S14.A | S14.B | S14.C | S14.D | S14.E | S14.F | S14.M,
  R: S14.A | S14.B | S14.E | S14.F | S14.G1 | S14.G2 | S14.M,
  S: S14.A | S14.F | S14.G1 | S14.G2 | S14.C | S14.D,
  T: S14.A | S14.I | S14.L,
  U: S14.B | S14.C | S14.D | S14.E | S14.F,
  V: S14.E | S14.F | S14.J | S14.K,
  W: S14.B | S14.C | S14.E | S14.F | S14.K | S14.M,
  X: S14.H | S14.J | S14.K | S14.M,
  Y: S14.H | S14.J | S14.L,
  Z: S14.A | S14.D | S14.J | S14.K,
  '-': S14.G1 | S14.G2,
  '/': S14.J | S14.K,
  '+': S14.G1 | S14.G2 | S14.I | S14.L,
  '%': S14.F | S14.C | S14.J | S14.K,
};

function drawDiagonalSeg(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (thickness * 0.44);
  const ny = (dx / len) * (thickness * 0.44);
  const trimX = (dx / len) * thickness * 0.45;
  const trimY = (dy / len) * thickness * 0.45;

  ctx.beginPath();
  ctx.moveTo(x1 + trimX, y1 + trimY);
  ctx.lineTo(x1 + trimX * 1.6 + nx, y1 + trimY * 1.6 + ny);
  ctx.lineTo(x2 - trimX * 1.6 + nx, y2 - trimY * 1.6 + ny);
  ctx.lineTo(x2 - trimX, y2 - trimY);
  ctx.lineTo(x2 - trimX * 1.6 - nx, y2 - trimY * 1.6 - ny);
  ctx.lineTo(x1 + trimX * 1.6 - nx, y1 + trimY * 1.6 - ny);
  ctx.closePath();
  ctx.fill();
}

export function draw14SegChar(
  ctx: CanvasRenderingContext2D,
  char: string,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: PhosphorPalette,
  options?: { color?: string; glow?: string; lampTest?: boolean },
): void {
  const normalized = char
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const mask = options?.lampTest ? 0x3fff : (FOURTEEN_SEG_MAP[normalized] ?? 0);
  const t = Math.max(2.1, Math.min(w * 0.165, h * 0.105));
  const xL = x + t * 0.55;
  const xR = x + w - t * 0.55;
  const xM = x + w * 0.5;
  const yT = y + t * 0.55;
  const yB = y + h - t * 0.55;
  const yM = y + h * 0.5;
  const gap = t * 0.36;

  const drawPass = (activeMask: number, fill: string, shadowColor: string, shadowBlur: number) => {
    ctx.save();
    ctx.translate(xM, yM);
    ctx.transform(1, 0, -0.095, 1, 0, 0);
    ctx.translate(-xM, -yM);
    ctx.fillStyle = fill;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;

    if (activeMask & S14.A) drawBeveledHSeg(ctx, xL + gap, xR - gap, yT, t);
    if (activeMask & S14.B) drawBeveledVSeg(ctx, xR, yT + gap, yM - gap, t);
    if (activeMask & S14.C) drawBeveledVSeg(ctx, xR, yM + gap, yB - gap, t);
    if (activeMask & S14.D) drawBeveledHSeg(ctx, xL + gap, xR - gap, yB, t);
    if (activeMask & S14.E) drawBeveledVSeg(ctx, xL, yM + gap, yB - gap, t);
    if (activeMask & S14.F) drawBeveledVSeg(ctx, xL, yT + gap, yM - gap, t);
    if (activeMask & S14.G1) drawBeveledHSeg(ctx, xL + gap, xM - gap * 0.5, yM, t * 0.92);
    if (activeMask & S14.G2) drawBeveledHSeg(ctx, xM + gap * 0.5, xR - gap, yM, t * 0.92);
    if (activeMask & S14.I) drawBeveledVSeg(ctx, xM, yT + t * 0.9, yM - t * 0.75, t * 0.88);
    if (activeMask & S14.L) drawBeveledVSeg(ctx, xM, yM + t * 0.75, yB - t * 0.9, t * 0.88);
    if (activeMask & S14.H) drawDiagonalSeg(ctx, xL + t * 0.6, yT + t * 0.65, xM - t * 0.25, yM - t * 0.4, t * 0.82);
    if (activeMask & S14.J) drawDiagonalSeg(ctx, xR - t * 0.6, yT + t * 0.65, xM + t * 0.25, yM - t * 0.4, t * 0.82);
    if (activeMask & S14.K) drawDiagonalSeg(ctx, xM - t * 0.25, yM + t * 0.4, xL + t * 0.6, yB - t * 0.65, t * 0.82);
    if (activeMask & S14.M) drawDiagonalSeg(ctx, xM + t * 0.25, yM + t * 0.4, xR - t * 0.6, yB - t * 0.65, t * 0.82);
    ctx.restore();
  };

  // Ghost unlit 14-segment etched starburst
  drawPass(0x3fff, palette.ghost, 'transparent', 0);

  if (mask !== 0) {
    const color = options?.color ?? palette.cyan;
    const glow = options?.glow ?? palette.cyanGlow;
    drawPass(mask, color, glow, palette.reverse ? 2 : 10);
    if (!palette.reverse) {
      drawPass(mask, palette.cyanCore, 'transparent', 0);
    }
  }
}

export function draw14SegString(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  charW: number,
  charH: number,
  palette: PhosphorPalette,
  options?: {
    spacing?: number;
    fixedSlots?: number;
    color?: string;
    glow?: string;
    lampTest?: boolean;
  },
): number {
  const spacing = options?.spacing ?? charW * 0.26;
  const color = options?.color ?? palette.cyan;
  const glow = options?.glow ?? palette.cyanGlow;
  let cursor = x;
  let slotsDrawn = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '.') {
      const dotR = Math.max(1.8, charH * 0.068);
      const cx = cursor - spacing * 0.22;
      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = glow;
      ctx.shadowBlur = palette.reverse ? 1 : 9;
      ctx.fillRect(cx - dotR, y + charH - dotR * 2.1, dotR * 2, dotR * 2);
      ctx.restore();
      cursor += dotR * 2.2;
      continue;
    }

    draw14SegChar(ctx, ch, cursor, y, charW, charH, palette, options);
    cursor += charW + spacing;
    slotsDrawn += 1;
  }

  if (options?.fixedSlots && slotsDrawn < options.fixedSlots) {
    for (let s = slotsDrawn; s < options.fixedSlots; s += 1) {
      draw14SegChar(ctx, ' ', cursor, y, charW, charH, palette, options);
      cursor += charW + spacing;
    }
  }

  return cursor;
}

// ---------------------------------------------------------------------------
// VFD ANNUNCIATOR MICRO-BADGES (Always draws etched ghost outline when OFF!)
// ---------------------------------------------------------------------------
export interface VfdBadgeItem {
  label: string;
  active: boolean;
  tone?: 'cyan' | 'aqua' | 'amber' | 'red';
  boxed?: boolean;
}

export function drawVfdBadge(
  ctx: CanvasRenderingContext2D,
  badge: VfdBadgeItem,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: PhosphorPalette,
  lampTest = false,
): void {
  const isLit = lampTest || badge.active;
  const tone = badge.tone ?? 'cyan';
  const activeColor =
    tone === 'red'
      ? palette.red
      : tone === 'amber'
        ? palette.amber
        : tone === 'aqua'
          ? palette.aqua
          : palette.cyan;
  const activeGlow =
    tone === 'red'
      ? palette.redGlow
      : tone === 'amber'
        ? palette.amberGlow
        : palette.cyanGlow;

  ctx.save();
  const fontSize = Math.max(8, Math.floor(h * 0.68));
  ctx.font = `700 ${fontSize}px "Share Tech Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (badge.boxed !== false) {
    ctx.strokeStyle = isLit ? activeColor : palette.ghostStrong;
    ctx.lineWidth = 1;
    if (isLit) {
      ctx.shadowColor = activeGlow;
      ctx.shadowBlur = palette.reverse ? 1 : 6;
      ctx.fillStyle = palette.reverse
        ? 'rgba(4, 25, 38, 0.14)'
        : tone === 'red'
          ? 'rgba(255, 43, 74, 0.16)'
          : tone === 'amber'
            ? 'rgba(255, 170, 44, 0.14)'
            : 'rgba(72, 238, 255, 0.11)';
      ctx.fillRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  ctx.fillStyle = isLit ? activeColor : palette.ghostStrong;
  ctx.shadowColor = isLit ? activeGlow : 'transparent';
  ctx.shadowBlur = isLit ? (palette.reverse ? 1 : 7) : 0;
  ctx.fillText(badge.label, x + w * 0.5, y + h * 0.54);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SEGMENTED HORIZONTAL LEVEL METER (Stereo L/R + Peak Hold + Color Phosphor Zones)
// ---------------------------------------------------------------------------
export function drawSegmentedMeter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  segments: number,
  level: number,
  peak: number,
  palette: PhosphorPalette,
  lampTest = false,
): void {
  const gap = 2;
  const segW = (w - gap * (segments - 1)) / segments;
  const activeCount = lampTest ? segments : Math.round(Math.max(0, Math.min(1, level)) * segments);
  const peakIdx = Math.min(segments - 1, Math.floor(Math.max(0, Math.min(1, peak)) * segments));

  for (let i = 0; i < segments; i += 1) {
    const sx = x + i * (segW + gap);
    const ratio = i / Math.max(1, segments - 1);
    const isLit = i < activeCount;
    const isPeak = !lampTest && peak > 0.06 && i === peakIdx;

    // Etched unlit glass phosphor segment
    ctx.fillStyle = palette.ghost;
    ctx.fillRect(sx, y, segW, h);

    if (isLit || isPeak) {
      let fill = palette.cyan;
      let glow = palette.cyanGlow;
      if (ratio >= 0.84) {
        fill = palette.red;
        glow = palette.redGlow;
      } else if (ratio >= 0.68) {
        fill = palette.amber;
        glow = palette.amberGlow;
      } else if (ratio >= 0.45) {
        fill = palette.aqua;
        glow = palette.cyanGlow;
      }

      ctx.save();
      ctx.fillStyle = fill;
      ctx.shadowColor = glow;
      ctx.shadowBlur = palette.reverse ? 1 : isPeak ? 8 : 5;
      ctx.fillRect(sx, y, segW, h);
      if (!palette.reverse && isLit) {
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.fillRect(sx + 0.5, y + 1, Math.max(1, segW - 1), Math.max(1, h * 0.3));
      }
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// MINI 7-BAND STEPPED DOT-MATRIX EQ CURVE (Classic Pioneer Easy EQ Indicator)
// ---------------------------------------------------------------------------
export function drawMiniEqCurve(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  curve: readonly number[],
  eqShort: string,
  palette: PhosphorPalette,
  lampTest = false,
): void {
  const cols = curve.length;
  const rows = 6;
  const labelH = 11;
  const gridH = h - labelH - 2;
  const colW = (w - (cols - 1) * 2) / cols;
  const rowH = (gridH - (rows - 1) * 1.5) / rows;

  // Frame
  ctx.save();
  ctx.strokeStyle = palette.ghostStrong;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, gridH + 1);

  for (let c = 0; c < cols; c += 1) {
    const litRows = lampTest ? rows : Math.max(1, Math.round(curve[c] * rows));
    for (let r = 0; r < rows; r += 1) {
      const rx = x + c * (colW + 2) + 1;
      const ry = y + (rows - 1 - r) * (rowH + 1.5) + 1;
      const active = r < litRows;
      const isTop = r === litRows - 1;
      ctx.fillStyle = active ? (isTop ? palette.aqua : palette.cyan) : palette.ghost;
      if (active) {
        ctx.shadowColor = palette.cyanGlow;
        ctx.shadowBlur = palette.reverse ? 0 : 4;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillRect(rx, ry, Math.max(2, colW - 1), Math.max(1.5, rowH));
    }
  }

  ctx.shadowBlur = palette.reverse ? 0 : 5;
  ctx.shadowColor = palette.cyanGlow;
  ctx.fillStyle = palette.cyan;
  ctx.font = '700 8.5px "Share Tech Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`EQ:${eqShort}`, x + w * 0.5, y + h);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 5x7 DOT-MATRIX FONT & SCROLLING RDS / CD-TEXT MARQUEE
// ---------------------------------------------------------------------------
const FONT_5X7: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '@': ['01110', '10001', '10111', '10101', '10110', '10000', '01111'],
  '•': ['00000', '00000', '01110', '01110', '01110', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export function drawDotMatrixMarquee(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  scrollColumns: number,
  palette: PhosphorPalette,
  lampTest = false,
  centered = false,
): void {
  const rows = 7;
  const pitch = Math.max(2, Math.floor(h / rows));
  const dotSize = Math.max(1.3, pitch - 0.85);
  const visibleCols = Math.floor(w / pitch);
  const startY = y + Math.floor((h - rows * pitch) * 0.5);

  // Normalize text into uppercase ASCII + bullet
  const clean = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const totalTextCols = Math.max(1, clean.length * 6);
  const offset = Math.floor(scrollColumns) % totalTextCols;

  ctx.save();
  // Unlit ghost dot-matrix grid
  ctx.fillStyle = palette.ghost;
  for (let c = 0; c < visibleCols; c += 1) {
    const px = x + c * pitch;
    for (let r = 0; r < rows; r += 1) {
      ctx.fillRect(px, startY + r * pitch, dotSize, dotSize);
    }
  }

  // Lit phosphor dots
  ctx.fillStyle = palette.cyan;
  ctx.shadowColor = palette.cyanGlow;
  ctx.shadowBlur = palette.reverse ? 0 : 4;

  if (centered && !lampTest) {
    const padCols = Math.max(0, Math.floor((visibleCols - totalTextCols) * 0.5));
    for (let c = 0; c < visibleCols; c += 1) {
      const srcCol = c - padCols;
      if (srcCol < 0 || srcCol >= totalTextCols) continue;
      const charIdx = Math.floor(srcCol / 6);
      const localCol = srcCol % 6;
      if (localCol === 5) continue;
      const ch = clean[charIdx] ?? ' ';
      const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
      const px = x + c * pitch;
      for (let r = 0; r < rows; r += 1) {
        if (glyph[r]?.[localCol] === '1') {
          ctx.fillRect(px, startY + r * pitch, dotSize, dotSize);
        }
      }
    }
    ctx.restore();
    return;
  }

  for (let c = 0; c < visibleCols; c += 1) {
    const srcCol = (c + offset) % totalTextCols;
    const charIdx = Math.floor(srcCol / 6);
    const localCol = srcCol % 6;
    if (!lampTest && localCol === 5) continue;

    const ch = clean[charIdx] ?? ' ';
    const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
    const px = x + c * pitch;

    for (let r = 0; r < rows; r += 1) {
      if (lampTest || glyph[r]?.[localCol] === '1') {
        ctx.fillRect(px, startY + r * pitch, dotSize, dotSize);
      }
    }
  }
  ctx.restore();
}
