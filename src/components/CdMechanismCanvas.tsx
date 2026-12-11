import { useEffect, useRef } from 'react';

export interface CdMechanismCanvasProps {
  open: boolean;
  ejected: boolean;
  reducedMotion: boolean;
}

/**
 * High-DPI Canvas Pioneer DEH-P6400 Internal Optical CD-ROM Transport
 * Draws a dense, structurally anchored 2002 Japanese car-audio CD mechanism:
 *   - Galvanized stamped steel frame + 4 machined corner screws + felt CD loading slot
 *   - Left dark-emerald fiberglass servo PCB with copper traces, SMD DSP IC (PD5621A),
 *     capacitors, meshing 3-gear servo train & amber ribbon FPC flex cable to the sled
 *   - Center stamped-aluminum recessed disc well with 4 rubber vibration dampers,
 *     large spinning iridescent CD-R (RELICWARE.OS), top magnetic clamp bridge arm,
 *     twin polished steel rails & seeking 780nm optical laser sled
 *   - Right steel bulkhead with live laser focus RF eye/oscilloscope trace & TOC table
 *   - Bottom 12-pin gold-plated detachable-face PCB connector bar
 */
export const CdMechanismCanvas = ({ open, ejected, reducedMotion }: CdMechanismCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ open, ejected, reducedMotion });

  useEffect(() => {
    stateRef.current = { open, ejected, reducedMotion };
  }, [open, ejected, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = canvas.clientWidth || 1000;
    let cssH = canvas.clientHeight || 360;
    let rafId = 0;
    let lastTime = performance.now();
    let discAngle = 0;
    let ejectAnim = 0;
    let laserPos = 0.35;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(280, Math.round(rect.width));
      cssH = Math.max(170, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    const drawGear = (
      cx: number,
      cy: number,
      r: number,
      teeth: number,
      angle: number,
      fill = '#3d4654',
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = fill;
      ctx.strokeStyle = 'rgba(218, 232, 248, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i += 1) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.8;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner spokes / hub
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#9aa8ba';
      ctx.fill();
      ctx.restore();
    };

    const drawScrew = (sx: number, sy: number, r = 4.5) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#323a46';
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 240, 252, 0.36)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = '#090b0f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.58, sy - r * 0.3);
      ctx.lineTo(sx + r * 0.58, sy + r * 0.3);
      ctx.moveTo(sx + r * 0.3, sy - r * 0.58);
      ctx.lineTo(sx - r * 0.3, sy + r * 0.58);
      ctx.stroke();
      ctx.restore();
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      const s = stateRef.current;

      const targetEject = s.ejected ? 1 : 0;
      ejectAnim += (targetEject - ejectAnim) * Math.min(1, dt * 6.5);
      if (!s.reducedMotion && s.open) {
        const spinSpeed = s.ejected ? 0.15 : 4.4;
        discAngle += dt * spinSpeed;
        laserPos = 0.2 + 0.62 * (0.5 + 0.5 * Math.sin(now * 0.0012) * Math.cos(now * 0.00047));
      }

      // 1. Galvanized stamped steel outer transport plate
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
      bgGrad.addColorStop(0, '#191e26');
      bgGrad.addColorStop(0.5, '#141820');
      bgGrad.addColorStop(1, '#101319');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Horizontal brushed steel hairline texture
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      for (let y = 0; y < cssH; y += 3) {
        ctx.fillRect(0, y, cssW, 1);
      }

      // 2. Top recessed black felt CD loading mouth + electric-blue guide LED strip
      const slotPad = Math.max(20, cssW * 0.045);
      const slotW = cssW - slotPad * 2;
      const slotY = 14;
      const slotH = 14;

      ctx.fillStyle = '#040507';
      ctx.fillRect(slotPad, slotY, slotW, slotH);
      ctx.strokeStyle = 'rgba(210, 228, 248, 0.26)';
      ctx.lineWidth = 1;
      ctx.strokeRect(slotPad + 0.5, slotY + 0.5, slotW - 1, slotH - 1);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      for (let x = slotPad + 4; x < slotPad + slotW - 4; x += 4) {
        ctx.fillRect(x, slotY + 2, 1, slotH - 4);
      }

      const ledGrad = ctx.createLinearGradient(slotPad, 0, slotPad + slotW, 0);
      ledGrad.addColorStop(0, 'rgba(0, 212, 255, 0)');
      ledGrad.addColorStop(0.15, 'rgba(72, 238, 255, 0.85)');
      ledGrad.addColorStop(0.5, 'rgba(220, 252, 255, 1)');
      ledGrad.addColorStop(0.85, 'rgba(72, 238, 255, 0.85)');
      ledGrad.addColorStop(1, 'rgba(0, 212, 255, 0)');
      ctx.save();
      ctx.fillStyle = ledGrad;
      ctx.shadowColor = 'rgba(0, 212, 255, 0.9)';
      ctx.shadowBlur = 10;
      ctx.fillRect(slotPad + 14, slotY + slotH - 2, slotW - 28, 2);
      ctx.restore();

      // 3. Main recessed internal transport bay divided into 3 engineered zones
      const bayX = slotPad;
      const bayY = slotY + slotH + 10;
      const bayW = slotW;
      const bayH = cssH - bayY - 18;

      ctx.fillStyle = '#090c11';
      ctx.fillRect(bayX, bayY, bayW, bayH);
      ctx.strokeStyle = 'rgba(186, 206, 230, 0.24)';
      ctx.strokeRect(bayX + 0.5, bayY + 0.5, bayW - 1, bayH - 1);

      const showSidePanels = bayW >= 620;
      const leftPanelW = showSidePanels ? Math.min(255, Math.floor(bayW * 0.25)) : 0;
      const rightPanelW = showSidePanels ? Math.min(255, Math.floor(bayW * 0.25)) : 0;
      const centerX = bayX + leftPanelW;
      const centerW = bayW - leftPanelW - rightPanelW;

      // =====================================================================
      // ZONE A (LEFT): SERVO CONTROLLER PCB + MESHING 3-GEAR TRAIN
      // =====================================================================
      if (showSidePanels) {
        const pcbX = bayX + 10;
        const pcbY = bayY + 10;
        const pcbW = leftPanelW - 18;
        const pcbH = bayH - 20;

        // Authentic dark-teal/emerald Pioneer automotive fiberglass PCB
        ctx.fillStyle = '#0a211e';
        ctx.fillRect(pcbX, pcbY, pcbW, pcbH);
        ctx.strokeStyle = 'rgba(64, 175, 152, 0.42)';
        ctx.strokeRect(pcbX + 0.5, pcbY + 0.5, pcbW - 1, pcbH - 1);

        // Copper PCB routing traces
        ctx.strokeStyle = 'rgba(54, 186, 156, 0.26)';
        ctx.lineWidth = 1.2;
        for (let t = 0; t < 7; t += 1) {
          const ty = pcbY + 18 + t * 14;
          ctx.beginPath();
          ctx.moveTo(pcbX + 8, ty);
          ctx.lineTo(pcbX + pcbW * 0.42, ty);
          ctx.lineTo(pcbX + pcbW * 0.52, ty + 8);
          ctx.lineTo(pcbX + pcbW - 8, ty + 8);
          ctx.stroke();
        }

        // Pioneer QFP-64 Servo DSP IC Chip ("PD5621A")
        const icW = Math.min(72, pcbW * 0.44);
        const icH = icW * 0.85;
        const icX = pcbX + 14;
        const icY = pcbY + 16;
        ctx.fillStyle = '#14171c';
        ctx.fillRect(icX, icY, icW, icH);
        ctx.strokeStyle = 'rgba(200, 215, 232, 0.35)';
        ctx.strokeRect(icX + 0.5, icY + 0.5, icW - 1, icH - 1);
        // Silver gull-wing IC pins
        ctx.fillStyle = '#9aa8b8';
        for (let p = 6; p < icW - 4; p += 6) {
          ctx.fillRect(icX + p, icY - 3, 2, 3);
          ctx.fillRect(icX + p, icY + icH, 2, 3);
        }
        for (let p = 6; p < icH - 4; p += 6) {
          ctx.fillRect(icX - 3, icY + p, 3, 2);
          ctx.fillRect(icX + icW, icY + p, 3, 2);
        }
        ctx.fillStyle = 'rgba(210, 228, 240, 0.72)';
        ctx.font = '700 7.5px "Share Tech Mono", monospace';
        ctx.fillText('PIONEER', icX + 6, icY + icH * 0.42);
        ctx.fillStyle = 'rgba(72, 238, 255, 0.78)';
        ctx.fillText('PD5621A', icX + 6, icY + icH * 0.68);

        // 3 Electrolytic audio-grade SMD capacitors
        const capX = icX + icW + 24;
        if (capX + 14 < pcbX + pcbW) {
          [0, 1, 2].forEach((cIdx) => {
            const cy = icY + 12 + cIdx * 24;
            if (cy + 10 > pcbY + pcbH - 58) return;
            ctx.beginPath();
            ctx.arc(capX, cy, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#8b99a8';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(capX, cy, 8, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.fillStyle = '#1b2029';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.stroke();
          });
        }

        // Interlocking 3-Gear Loading Servo Train mounted on lower PCB sub-plate
        const gearBaseY = pcbY + pcbH - 36;
        const g1R = Math.min(24, pcbH * 0.14);
        const g2R = g1R * 0.74;
        const g3R = g1R * 0.56;
        const g1X = pcbX + g1R + 14;
        const g2X = g1X + g1R + g2R - 3;
        const g2Y = gearBaseY - g1R * 0.42;
        const g3X = g2X + g2R + g3R - 3;
        const g3Y = gearBaseY + 4;

        // Mounting steel bracket behind gears
        ctx.fillStyle = '#1b212a';
        ctx.fillRect(pcbX + 6, gearBaseY - g1R - 10, pcbW - 12, g1R * 2 + 16);
        ctx.strokeStyle = 'rgba(200, 218, 236, 0.22)';
        ctx.strokeRect(pcbX + 6.5, gearBaseY - g1R - 9.5, pcbW - 13, g1R * 2 + 15);

        drawGear(g1X, gearBaseY, g1R, 14, discAngle * 0.42, '#4a5566');
        drawGear(g2X, g2Y, g2R, 10, -discAngle * 0.58 + 0.25, '#667386');
        if (g3X + g3R < pcbX + pcbW - 6) {
          drawGear(g3X, g3Y, g3R, 8, discAngle * 0.74, '#b88f38');
        }
        drawScrew(pcbX + 8, pcbY + 8, 3);
        drawScrew(pcbX + pcbW - 8, pcbY + 8, 3);
      }

      // =====================================================================
      // ZONE B (CENTER): STAMPED ALUMINUM DISC WELL, CD-R, CLAMP BRIDGE & LASER
      // =====================================================================
      ctx.save();
      ctx.beginPath();
      ctx.rect(centerX, bayY + 1, centerW, bayH - 2);
      ctx.clip();

      const discR = Math.max(58, Math.min(bayH * 0.43, centerW * 0.36, 142));
      const discCx = centerX + centerW * 0.47;
      const discCy = bayY + bayH * 0.53 - ejectAnim * (discR * 0.65);

      // Recessed circular brushed-metal disc well + 4 anti-vibration rubber dampers
      ctx.beginPath();
      ctx.arc(discCx, bayY + bayH * 0.53, discR + 12, 0, Math.PI * 2);
      ctx.fillStyle = '#0f131a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 208, 230, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 4 Shock-mount rubber damper corner posts
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([dx, dy]) => {
        const px = discCx + dx * (discR + 16);
        const py = bayY + bayH * 0.53 + dy * (discR * 0.78);
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#1c212b';
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 204, 228, 0.25)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#48eeff';
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Top rubber feed roller bar near the felt loading slot
      ctx.fillStyle = '#202630';
      ctx.fillRect(centerX + 18, bayY + 5, centerW - 36, 9);
      ctx.strokeStyle = 'rgba(205, 224, 244, 0.24)';
      ctx.strokeRect(centerX + 18.5, bayY + 5.5, centerW - 37, 8);
      for (let rx = centerX + 26; rx < centerX + centerW - 26; rx += 10) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(rx, bayY + 6, 3, 7);
      }

      // Spinning iridescent CD-R polycarbonate disc
      ctx.save();
      ctx.translate(discCx, discCy);
      ctx.rotate(discAngle);

      const discGrad = ctx.createConicGradient(0, 0, 0);
      discGrad.addColorStop(0, '#1e2c3a');
      discGrad.addColorStop(0.14, '#5a87a8');
      discGrad.addColorStop(0.26, '#a4f4ff');
      discGrad.addColorStop(0.4, '#20303f');
      discGrad.addColorStop(0.55, '#3e8598');
      discGrad.addColorStop(0.7, '#c2f9ff');
      discGrad.addColorStop(0.84, '#1e2c3a');
      discGrad.addColorStop(1, '#1e2c3a');

      ctx.beginPath();
      ctx.arc(0, 0, discR, 0, Math.PI * 2);
      ctx.fillStyle = discGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(225, 250, 255, 0.62)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Concentric laser data track grooves
      ctx.strokeStyle = 'rgba(2, 14, 24, 0.28)';
      ctx.lineWidth = 0.85;
      for (let rr = discR * 0.38; rr < discR * 0.95; rr += 6) {
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Silkscreened disc text
      ctx.fillStyle = 'rgba(4, 14, 24, 0.78)';
      ctx.font = `700 ${Math.max(8, Math.round(discR * 0.085))}px "Share Tech Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('RELICWARE.OS // CD-R', 0, -discR * 0.56);
      ctx.fillText('DEH-R6400 MASTER DISC', 0, discR * 0.64);

      // Machined magnetic spindle clamp hub
      ctx.beginPath();
      ctx.arc(0, 0, discR * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = '#2d3542';
      ctx.fill();
      ctx.strokeStyle = 'rgba(225, 240, 255, 0.52)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#9bb0c8';
      for (let k = 0; k < 4; k += 1) {
        const ka = (k * Math.PI * 2) / 4;
        ctx.fillRect(
          Math.cos(ka) * discR * 0.17 - 2,
          Math.sin(ka) * discR * 0.17 - 2,
          4,
          4,
        );
      }
      ctx.beginPath();
      ctx.arc(0, 0, discR * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = '#080b10';
      ctx.fill();
      ctx.restore();

      // Stamped steel top clamp bridge arm spanning across the spindle
      const bridgeY = bayY + bayH * 0.53;
      const railStartX = discCx + discR * 0.24;
      const railEndX = Math.min(centerX + centerW - 14, discCx + discR + 36);

      // Amber Kapton FPC flex ribbon cable sweeping from PCB to optical sled
      const sledX = railStartX + (railEndX - railStartX - 28) * laserPos;
      ctx.save();
      ctx.strokeStyle = 'rgba(218, 134, 42, 0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(centerX + 4, bridgeY + 26);
      ctx.bezierCurveTo(
        centerX + centerW * 0.28,
        bridgeY + 54,
        sledX - 24,
        bridgeY + 42,
        sledX + 10,
        bridgeY + 12,
      );
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 200, 110, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Twin polished steel optical guide rods
      ctx.fillStyle = '#6c7a8d';
      ctx.fillRect(railStartX, bridgeY - 10, railEndX - railStartX, 3);
      ctx.fillRect(railStartX, bridgeY + 8, railEndX - railStartX, 3);

      // Optical Laser Pickup Sled Carriage
      ctx.fillStyle = '#252c38';
      ctx.fillRect(sledX, bridgeY - 14, 28, 28);
      ctx.strokeStyle = 'rgba(212, 228, 246, 0.45)';
      ctx.strokeRect(sledX + 0.5, bridgeY - 13.5, 27, 27);

      // Glowing 780nm laser objective lens
      ctx.save();
      const lensX = sledX + 10;
      const laserActive = !s.ejected;
      ctx.beginPath();
      ctx.arc(lensX, bridgeY, 5, 0, Math.PI * 2);
      ctx.fillStyle = laserActive ? '#48eeff' : '#3a4654';
      if (laserActive) {
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 14;
      }
      ctx.fill();
      if (laserActive) {
        ctx.beginPath();
        ctx.arc(lensX, bridgeY, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ff2b4a';
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      // =====================================================================
      // ZONE C (RIGHT): LASER RF TELEMETRY & TOC TABLE BULKHEAD
      // =====================================================================
      if (showSidePanels) {
        const rx = bayX + bayW - rightPanelW + 8;
        const ry = bayY + 10;
        const rw = rightPanelW - 18;
        const rh = bayH - 20;

        ctx.fillStyle = '#050b12';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = 'rgba(72, 238, 255, 0.34)';
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

        // Mini dot-matrix header strip
        ctx.fillStyle = '#48eeff';
        ctx.fillRect(rx + 1, ry + 1, rw - 2, 16);
        ctx.fillStyle = '#020b14';
        ctx.font = '700 9px "Share Tech Mono", monospace';
        ctx.fillText(s.ejected ? 'DISC BAY : EJECTED' : 'OPTICAL SERVO : LOCK', rx + 7, ry + 12);

        // Status rows
        ctx.font = '600 9px "Share Tech Mono", monospace';
        ctx.fillStyle = '#cdf8ff';
        ctx.fillText(`SPINDLE : ${s.ejected ? '000 RPM' : '480 RPM'}`, rx + 8, ry + 32);
        ctx.fillText(`LASER   : ${s.ejected ? 'STANDBY' : '780nm ON'}`, rx + 8, ry + 47);
        ctx.fillText('MEDIA   : RELICWARE.OS', rx + 8, ry + 62);
        ctx.fillText('TOC     : 05 TRACKS OK', rx + 8, ry + 77);

        // Live RF Eye-Pattern / Focus Servo Oscilloscope Box
        const scopeY = ry + 88;
        const scopeH = Math.max(46, rh - 102);
        ctx.fillStyle = '#02070d';
        ctx.fillRect(rx + 8, scopeY, rw - 16, scopeH);
        ctx.strokeStyle = 'rgba(72, 238, 255, 0.25)';
        ctx.strokeRect(rx + 8.5, scopeY + 0.5, rw - 17, scopeH - 1);

        // Scope center crosshair
        const midScopeY = scopeY + scopeH * 0.5;
        ctx.strokeStyle = 'rgba(72, 238, 255, 0.14)';
        ctx.beginPath();
        ctx.moveTo(rx + 10, midScopeY);
        ctx.lineTo(rx + rw - 10, midScopeY);
        ctx.stroke();

        // Live RF waveform trace
        ctx.save();
        ctx.strokeStyle = s.ejected ? 'rgba(255, 170, 44, 0.5)' : '#32ffd2';
        ctx.lineWidth = 1.4;
        if (!s.ejected) {
          ctx.shadowColor = 'rgba(0, 212, 255, 0.65)';
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();
        const pts = Math.max(20, Math.floor((rw - 24) / 3));
        const timePhase = s.reducedMotion ? 0 : now * 0.008;
        for (let i = 0; i <= pts; i += 1) {
          const u = i / pts;
          const sx = rx + 12 + u * (rw - 24);
          const amp = s.ejected ? 1.5 : scopeH * 0.32;
          const sy =
            midScopeY +
            Math.sin(u * 26 - timePhase) * amp * Math.sin(u * Math.PI) +
            Math.cos(u * 52 + timePhase * 1.4) * (amp * 0.32);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(130, 224, 245, 0.65)';
        ctx.font = '600 8px "Share Tech Mono", monospace';
        ctx.fillText('RF FOCUS SERVO', rx + 12, scopeY + 11);
      }

      // 4. Bottom 12-Pin Gold Detachable-Face PCB Contact Block + Silkscreen Legend
      const pinStartX = slotPad + 8;
      const pinY = cssH - 11;
      ctx.fillStyle = '#05070a';
      ctx.fillRect(pinStartX - 4, pinY - 3, 108, 11);
      for (let p = 0; p < 12; p += 1) {
        ctx.fillStyle = p % 2 === 0 ? '#ebc35c' : '#c69834';
        ctx.fillRect(pinStartX + p * 8.5, pinY, 5.5, 5);
      }
      ctx.fillStyle = 'rgba(196, 214, 232, 0.52)';
      ctx.font = '600 8px "Share Tech Mono", monospace';
      ctx.fillText('FACEPLATE 12-PIN INTERFACE', pinStartX + 114, pinY + 5);

      // 4 machined Phillips corner screws
      drawScrew(10, 10);
      drawScrew(cssW - 10, 10);
      drawScrew(10, cssH - 10);
      drawScrew(cssW - 10, cssH - 10);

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
      className="cd-mech-canvas"
      aria-label="Mecanismo óptico interno CD-ROM Pioneer DEH-R6400"
    />
  );
};
