import { useEffect, useRef } from 'react';
import './MasterCore.css';

export const MasterCore = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 500;
    let height = 500;

    // 3D Geometry settings
    const layers = 8;
    const sides = 8;
    const tiltX = 0.4;
    let angleY = 0.35;
    let animationFrameId = 0;

    const activeFaces = new Set<string>(['1-2', '2-5', '3-0', '4-3', '5-6', '6-1']);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || 400;
      height = parent.clientHeight || 400;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let panelIntervalId: number | null = null;
    if (!prefersReducedMotion) {
      panelIntervalId = window.setInterval(() => {
        activeFaces.clear();
        const numActive = Math.floor(Math.random() * 6) + 4;
        for (let k = 0; k < numActive; k++) {
          const l = Math.floor(Math.random() * (layers - 1));
          const s = Math.floor(Math.random() * sides);
          activeFaces.add(`${l}-${s}`);
        }
      }, 950);
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const minDim = Math.min(width, height);
      const radius = minDim * 0.22;
      const rowHeight = minDim * 0.072;
      const yOffset = -((layers - 1) * rowHeight) / 2;

      // Build nodes scaled to container dimensions
      const nodes: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i < layers; i++) {
        for (let j = 0; j < sides; j++) {
          const angle = (j / sides) * Math.PI * 2;
          nodes.push({
            x: Math.cos(angle) * radius,
            y: yOffset + i * rowHeight,
            z: Math.sin(angle) * radius,
          });
        }
      }

      // Draw background HUD orbital rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.4);
      ctx.rotate(-angleY * 0.5);

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(230, 0, 0, 0.26)';
      ctx.lineWidth = 1;
      ctx.arc(0, 0, radius + minDim * 0.11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.setLineDash([18, 14, 5, 10]);
      ctx.strokeStyle = 'rgba(230, 0, 0, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.arc(0, 0, radius + minDim * 0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Project nodes to 2D
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const fov = 600;

      const projected = nodes.map((node) => {
        const x1 = node.x * cosY - node.z * sinY;
        const z1 = node.z * cosY + node.x * sinY;
        const y1 = node.y;

        const y2 = y1 * cosX - z1 * sinX;
        const z2 = z1 * cosX + y1 * sinX;

        const scale = fov / (fov + z2 + 200);
        return {
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          z: z2,
          scale,
        };
      });

      // Painter's algorithm depth sort
      const faces = [];
      for (let i = 0; i < layers - 1; i++) {
        for (let j = 0; j < sides; j++) {
          const p1 = projected[i * sides + j];
          const p2 = projected[i * sides + ((j + 1) % sides)];
          const p3 = projected[(i + 1) * sides + ((j + 1) % sides)];
          const p4 = projected[(i + 1) * sides + j];

          faces.push({
            z: (p1.z + p2.z + p3.z + p4.z) / 4,
            pts: [p1, p2, p3, p4],
            isActive: activeFaces.has(`${i}-${j}`),
          });
        }
      }

      faces.sort((a, b) => b.z - a.z);

      faces.forEach((face) => {
        ctx.beginPath();
        ctx.moveTo(face.pts[0].px, face.pts[0].py);
        ctx.lineTo(face.pts[1].px, face.pts[1].py);
        ctx.lineTo(face.pts[2].px, face.pts[2].py);
        ctx.lineTo(face.pts[3].px, face.pts[3].py);
        ctx.closePath();

        const depthFactor = Math.max(0.1, 1 - (face.z + 100) / 320);

        if (face.isActive) {
          ctx.fillStyle = `rgba(230, 0, 0, ${0.35 * depthFactor + 0.22})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 110, 110, ${0.85 * depthFactor})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(10, 10, 10, ${0.82 * depthFactor})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(230, 0, 0, ${0.22 * depthFactor + 0.06})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      // Central structural axis
      ctx.beginPath();
      ctx.moveTo(cx, cy - layers * rowHeight * 0.45);
      ctx.lineTo(cx, cy + layers * rowHeight * 0.45);
      ctx.strokeStyle = 'rgba(230, 0, 0, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#e60000';
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Orbital data nodes
      const time = prefersReducedMotion ? 1.2 : Date.now() * 0.001;
      for (let o = 0; o < 3; o++) {
        const oRadius = radius + minDim * (0.08 + o * 0.036);
        const oAngle = time * (0.75 + o * 0.35) + (o * Math.PI) / 2;

        const ox = Math.cos(oAngle) * oRadius;
        const oz = Math.sin(oAngle) * oRadius;
        const oy = Math.sin(time * 1.6 + o) * 24;

        const oz1 = oz * cosX + oy * sinX;
        const oy1 = oy * cosX - oz * sinX;

        const scale = fov / (fov + oz1 + 200);
        const opx = cx + ox * scale;
        const opy = cy + oy1 * scale;

        ctx.beginPath();
        ctx.arc(opx, opy, 2.8 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ffffff';
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (!prefersReducedMotion) {
        angleY += 0.0028;
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    draw();

    const handleResizeRedraw = () => {
      resize();
      if (prefersReducedMotion) {
        draw();
      }
    };

    window.removeEventListener('resize', resize);
    window.addEventListener('resize', handleResizeRedraw);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (panelIntervalId !== null) {
        window.clearInterval(panelIntervalId);
      }
      window.removeEventListener('resize', handleResizeRedraw);
    };
  }, []);

  return (
    <div className="master-core-wrapper" aria-hidden="true">
      <div className="hud-corner top-left" />
      <div className="hud-corner top-right" />
      <div className="hud-corner bottom-left" />
      <div className="hud-corner bottom-right" />

      <div className="hud-tag top-tag">
        <span className="hud-dot" />
        ARCH // CLOUD-NATIVE
      </div>
      <div className="hud-tag bottom-tag">RELICWARE · CORE</div>

      <canvas ref={canvasRef} className="master-core-canvas" />
    </div>
  );
};
