import { useEffect, useRef } from 'react';
import { GAME_ASSETS } from '../game/assets';

interface TitleMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  kind: 'dust' | 'ember' | 'petal';
  phase: number;
  rot: number;
  vRot: number;
}

interface TitleBird {
  u: number;
  v: number;
  speed: number;
  scale: number;
  phase: number;
}

function createMotes(count: number): TitleMote[] {
  return Array.from({ length: count }, (_, i) => {
    const kind: TitleMote['kind'] =
      i % 6 === 0 ? 'petal' : i % 3 === 0 ? 'ember' : 'dust';
    return {
      x: Math.random(),
      y: Math.random(),
      r: kind === 'petal' ? 3.2 + Math.random() * 2.4 : kind === 'ember' ? 1.8 + Math.random() * 2.1 : 1.1 + Math.random() * 1.6,
      vx: kind === 'petal' ? 0.022 + Math.random() * 0.028 : kind === 'ember' ? -0.018 - Math.random() * 0.022 : 0.008 + Math.random() * 0.012,
      vy: kind === 'petal' ? 0.01 + Math.random() * 0.014 : kind === 'ember' ? -0.024 - Math.random() * 0.028 : -0.006 - Math.random() * 0.01,
      alpha: 0.35 + Math.random() * 0.55,
      kind,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 3.2,
    };
  });
}

function createBirds(): TitleBird[] {
  return [
    { u: 0.31, v: 0.16, speed: 0.014, scale: 1.0, phase: 0.2 },
    { u: 0.36, v: 0.19, speed: 0.011, scale: 0.78, phase: 2.1 },
    { u: 0.44, v: 0.12, speed: 0.009, scale: 0.62, phase: 4.4 },
  ];
}

/**
 * Full-screen 60fps Canvas2D living title backdrop animating the exact key-art painting:
 * - Samurai chest/shoulder breathing & gentle breeze sway
 * - Rippling crimson cloak tails & trailing topknot hair strands
 * - Periodic gleaming sunlight glint sweeping down the katana blade + tip star flare
 * - Sweeping golden crepuscular sunbeams across Persepolis
 * - Soaring valley eagles, drifting embers, golden dust & pomegranate petals
 */
export function TitleLivingCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = GAME_ASSETS.titleBg;
    let imgReady = false;
    img.onload = () => {
      imgReady = true;
    };

    const motes = createMotes(54);
    const birds = createBirds();

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let lastTs = performance.now();
    let t = 0;

    const drawRibbon = (
      x0: number,
      y0: number,
      len: number,
      baseW: number,
      colorRoot: string,
      colorTip: string,
      outline: string,
      time: number,
      phase: number,
      windAmp: number,
      angleBase: number
    ) => {
      const segs = 12;
      const topPts: { x: number; y: number }[] = [];
      const botPts: { x: number; y: number }[] = [];
      for (let i = 0; i <= segs; i++) {
        const p = i / segs;
        const wave = Math.sin(time * 4.2 - p * 4.5 + phase) * windAmp * Math.pow(p, 1.35);
        const flutter = Math.sin(time * 8.6 - p * 7.2 + phase * 1.4) * (windAmp * 0.24) * p;
        const cx = x0 + Math.cos(angleBase) * len * p - p * p * len * 0.18;
        const cy = y0 + Math.sin(angleBase) * len * p + wave + flutter;
        // Thin tapered root blends smoothly out of existing painted cloth
        const profile = Math.sin(Math.pow(p, 0.72) * Math.PI * 0.88);
        const thick = baseW * (1 - p * 0.85) * (0.35 + profile * 0.75);
        topPts.push({ x: cx, y: cy - thick * 0.5 });
        botPts.push({ x: cx, y: cy + thick * 0.5 });
      }
      const endX = topPts[topPts.length - 1].x;
      const endY = topPts[topPts.length - 1].y;
      const grad = ctx.createLinearGradient(x0, y0, endX, endY);
      grad.addColorStop(0, colorRoot);
      grad.addColorStop(1, colorTip);

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      t += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0e1928';
      ctx.fillRect(0, 0, w, h);

      if (imgReady) {
        // Exact object-cover object-left transform with silky slow camera pan/breathe
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const breatheZoom = 1.035 + Math.sin(t * 0.42) * 0.025;
        const baseScale = Math.max(w / iw, h / ih);
        const scale = baseScale * breatheZoom;
        const drawW = iw * scale;
        const drawH = ih * scale;
        const panX = (Math.sin(t * 0.28) * 0.5 - 0.5) * Math.min(drawW - w, 30);
        const panY = (h - drawH) * 0.5 + Math.cos(t * 0.34) * Math.min(Math.max(0, (drawH - h) * 0.32), 11);

        const toX = (u: number) => panX + u * drawW;
        const toY = (v: number) => panY + v * drawH;
        const scaleUnit = drawH / 471;

        // 1. Base painting rendered razor-sharp (zero double-image ghosting!)
        ctx.drawImage(img, panX, panY, drawW, drawH);

        // 2. Subtle seamless horizontal wind-ripple ribbons extending from behind the tattered crimson cloak edges
        drawRibbon(
          toX(0.132),
          toY(0.49),
          44 * scaleUnit,
          14 * scaleUnit,
          'rgba(136, 56, 44, 0.85)',
          'rgba(164, 78, 56, 0.42)',
          'rgba(34, 18, 16, 0.4)',
          t,
          0.0,
          10 * scaleUnit,
          Math.PI * 0.84
        );
        drawRibbon(
          toX(0.125),
          toY(0.55),
          54 * scaleUnit,
          15 * scaleUnit,
          'rgba(118, 46, 38, 0.86)',
          'rgba(142, 62, 48, 0.38)',
          'rgba(28, 14, 14, 0.42)',
          t,
          1.4,
          13 * scaleUnit,
          Math.PI * 0.8
        );
        drawRibbon(
          toX(0.155),
          toY(0.665),
          36 * scaleUnit,
          9 * scaleUnit,
          'rgba(92, 34, 30, 0.84)',
          'rgba(128, 48, 40, 0.32)',
          'rgba(24, 14, 14, 0.38)',
          t,
          2.7,
          8.5 * scaleUnit,
          Math.PI * 0.86
        );
        // Ultra-fine wispy topknot hair strands catching the valley wind
        drawRibbon(
          toX(0.184),
          toY(0.328),
          16 * scaleUnit,
          2.4 * scaleUnit,
          'rgba(36, 28, 28, 0.78)',
          'rgba(36, 28, 28, 0.08)',
          '',
          t,
          3.4,
          4.5 * scaleUnit,
          Math.PI * 0.94
        );
        drawRibbon(
          toX(0.184),
          toY(0.338),
          13 * scaleUnit,
          1.8 * scaleUnit,
          'rgba(48, 34, 32, 0.65)',
          'rgba(48, 34, 32, 0.05)',
          '',
          t,
          4.1,
          3.8 * scaleUnit,
          Math.PI * 0.98
        );

        // 3. Sweeping golden crepuscular sunbeams from upper-left sunrise
        ctx.save();
        const sunX = toX(0.08);
        const sunY = toY(0.16);
        for (let r = 0; r < 4; r++) {
          const ang = 0.28 + r * 0.14 + Math.sin(t * 0.38 + r * 1.3) * 0.04;
          const beamLen = drawW * 0.74;
          const beamW = drawH * (0.068 + (r % 2) * 0.036);
          const alpha = 0.06 + (Math.sin(t * 0.72 + r * 1.7) * 0.5 + 0.5) * 0.06;
          ctx.save();
          ctx.translate(sunX, sunY);
          ctx.rotate(ang);
          const bg = ctx.createLinearGradient(0, 0, beamLen, 0);
          bg.addColorStop(0, `rgba(255, 224, 148, ${(alpha * 1.6).toFixed(3)})`);
          bg.addColorStop(0.55, `rgba(246, 184, 88, ${alpha.toFixed(3)})`);
          bg.addColorStop(1, 'rgba(246, 184, 88, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(0, -beamW * 0.18);
          ctx.lineTo(beamLen, -beamW * 0.85);
          ctx.lineTo(beamLen, beamW * 0.85);
          ctx.lineTo(0, beamW * 0.18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // 4. Soft pulsing sunrise halo behind the samurai silhouette
        ctx.save();
        const glowX = toX(0.195);
        const glowY = toY(0.42);
        const glowR = drawH * (0.28 + Math.sin(t * 1.45) * 0.04);
        const sg = ctx.createRadialGradient(glowX, glowY, glowR * 0.08, glowX, glowY, glowR);
        sg.addColorStop(0, `rgba(255, 212, 124, ${(0.22 + Math.sin(t * 1.45) * 0.09).toFixed(3)})`);
        sg.addColorStop(0.5, 'rgba(232, 134, 58, 0.08)');
        sg.addColorStop(1, 'rgba(232, 134, 58, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // 5. Gracefully soaring valley eagles over Persepolis
        ctx.save();
        ctx.strokeStyle = 'rgba(42, 26, 20, 0.56)';
        ctx.lineCap = 'round';
        for (const b of birds) {
          b.u += b.speed * dt;
          if (b.u > 0.66) b.u = 0.06;
          const bx = toX(b.u);
          const by = toY(b.v + Math.sin(t * 0.9 + b.phase) * 0.012);
          const flap = Math.sin(t * 4.4 + b.phase) * 5 * b.scale;
          const span = 9.5 * b.scale * (drawH / 520);
          ctx.lineWidth = Math.max(1.0, 1.5 * b.scale);
          ctx.beginPath();
          ctx.moveTo(bx - span, by - flap * 0.5);
          ctx.quadraticCurveTo(bx - span * 0.45, by - 4.5 * b.scale + flap * 0.35, bx, by);
          ctx.quadraticCurveTo(bx + span * 0.45, by - 4.5 * b.scale + flap * 0.35, bx + span, by - flap * 0.5);
          ctx.stroke();
        }
        ctx.restore();

        // 6. Periodic blazing sunlight glint sliding down the Samurai's exact katana blade!
        const glintCycle = t % 2.4;
        if (glintCycle < 1.05) {
          const p = glintCycle / 1.05;
          const x1 = toX(0.228);
          const y1 = toY(0.584);
          const x2 = toX(0.351);
          const y2 = toY(0.713);
          const gx = x1 + (x2 - x1) * p;
          const gy = y1 + (y2 - y1) * p;
          const fade = Math.sin(p * Math.PI);
          const len = (22 + fade * 18) * scaleUnit;

          ctx.save();
          ctx.globalAlpha = Math.min(1, fade * 1.15);
          const gl = ctx.createRadialGradient(gx, gy, 1, gx, gy, len * 0.8);
          gl.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          gl.addColorStop(0.42, 'rgba(255, 226, 146, 0.6)');
          gl.addColorStop(1, 'rgba(255, 200, 92, 0)');
          ctx.fillStyle = gl;
          ctx.beginPath();
          ctx.arc(gx, gy, len * 0.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0 * scaleUnit;
          ctx.beginPath();
          ctx.moveTo(gx - len * 0.58, gy);
          ctx.lineTo(gx + len * 0.58, gy);
          ctx.moveTo(gx, gy - len * 0.36);
          ctx.lineTo(gx, gy + len * 0.36);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 8. Multi-depth wind-swept golden dust, warm embers & drifting petals
      for (const m of motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt + Math.sin(t * 1.8 + m.phase) * 0.004 * dt;
        m.rot += m.vRot * dt;
        if (m.x > 1.06) m.x = -0.04;
        if (m.x < -0.06) m.x = 1.04;
        if (m.y < -0.06) m.y = 1.04;
        if (m.y > 1.06) m.y = -0.04;

        const px = m.x * w;
        const py = m.y * h;
        const pulse = 0.72 + Math.sin(t * 3.1 + m.phase) * 0.28;
        ctx.save();
        ctx.globalAlpha = m.alpha * pulse;
        if (m.kind === 'petal') {
          ctx.translate(px, py);
          ctx.rotate(m.rot);
          ctx.fillStyle = '#e88b76';
          ctx.beginPath();
          ctx.ellipse(0, 0, m.r * 1.5, m.r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.kind === 'ember') {
          ctx.fillStyle = '#ffcb6b';
          ctx.shadowColor = 'rgba(255, 168, 56, 0.85)';
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#f5dfb1';
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="title-living-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
