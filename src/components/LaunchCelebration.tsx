import React, { useEffect, useRef } from 'react';
import { X, RotateCcw } from 'lucide-react';

interface LaunchCelebrationProps {
  open: boolean;
  onClose: () => void;
  onOpenLab: () => void;
}

const EARTH_HORIZON_IMG = '/src/assets/images/earth_launch_horizon_1798190434608.jpg';

export function LaunchCelebration({ open, onClose, onOpenLab }: LaunchCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!open) return;
    startRef.current = performance.now();
    let raf = 0;

    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      color: string;
    }[] = [];

    const trail: { x: number; y: number }[] = [];

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const elapsed = (now - startRef.current) / 1000;
      const cx = cw / 2;
      const cy = ch * 0.56;

      // Subtle glowing stars
      for (let i = 0; i < 65; i++) {
        const sx = (i * 173 + 19) % cw;
        const sy = (i * 97 + 41) % (ch * 0.85);
        const tw = 0.35 + 0.55 * Math.sin(elapsed * 2 + i * 1.7);
        ctx.fillStyle = `rgba(255, 243, 176, ${tw * 0.7})`;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Calculate rocket phase: 0-3.2s blastoff straight up, 3.2s+ entering golden ellipse orbit
      let rx = cx;
      let ry = ch * 0.88;
      let angle = 0;
      let thrusting = true;

      if (elapsed < 3.2) {
        const p = elapsed / 3.2;
        const ease = p * p * (3 - 2 * p);
        ry = ch * 0.88 - ease * (ch * 0.56);
        rx = cx + Math.sin(elapsed * 18) * (elapsed < 1.2 ? 1.8 : 0.6);
        angle = ease * 0.35;
      } else {
        const ot = (elapsed - 3.2) * 0.9;
        const orbRx = Math.min(cw * 0.32, 260);
        const orbRy = Math.min(ch * 0.2, 130);
        const theta = -Math.PI / 2 + ot;
        rx = cx + Math.cos(theta) * orbRx;
        ry = cy + Math.sin(theta) * orbRy;
        const vx = -Math.sin(theta) * orbRx;
        const vy = Math.cos(theta) * orbRy;
        angle = Math.atan2(vy, vx) + Math.PI / 2;
        thrusting = elapsed < 4.8;

        // Draw golden target orbit ellipse
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.38)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, orbRx, orbRy, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Record orbital trail
      trail.push({ x: rx, y: ry });
      if (trail.length > 130) trail.shift();
      if (trail.length > 1) {
        ctx.beginPath();
        trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.72)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Spawn golden exhaust / spark particles
      if (thrusting) {
        for (let k = 0; k < 4; k++) {
          const backX = -Math.sin(angle);
          const backY = Math.cos(angle);
          const spread = (Math.random() - 0.5) * 0.7;
          const speed = 70 + Math.random() * 140;
          particles.push({
            x: rx + backX * 26,
            y: ry + backY * 26,
            vx: (backX + spread) * speed,
            vy: (backY + spread) * speed,
            life: 0,
            maxLife: 0.5 + Math.random() * 0.45,
            size: 3 + Math.random() * 4.5,
            color: k % 2 === 0 ? '#FFF3B0' : k % 3 === 0 ? '#FFB703' : '#FB8500',
          });
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += 0.016;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * 0.016;
        pt.y += pt.vy * 0.016;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw assembled rocket
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(angle);
      // Nose fairing
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(-9, -12);
      ctx.lineTo(9, -12);
      ctx.closePath();
      ctx.fill();
      // Main fuselage
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-9, -12, 18, 28);
      // Golden band
      ctx.fillStyle = '#FB8500';
      ctx.fillRect(-9, 2, 18, 6);
      // Fins
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.moveTo(-9, 8);
      ctx.lineTo(-17, 20);
      ctx.lineTo(-9, 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(9, 8);
      ctx.lineTo(17, 20);
      ctx.lineTo(9, 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0D17] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Пуужин амжилттай хөөрлөө"
    >
      {/* Background generated Earth horizon */}
      <img
        src={EARTH_HORIZON_IMG}
        alt="Сансраас харагдах Дэлхийн алтан мандал"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-65"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D17]/80 via-[#0B0D17]/40 to-[#0B0D17]/85" />

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      <button
        type="button"
        onClick={onClose}
        aria-label="Хаах"
        className="absolute top-5 right-5 z-20 p-2.5 rounded-full bg-[#121526]/80 border border-white/20 text-white hover:border-[#FFB703] transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Celebratory Typography Overlay */}
      <div className="relative z-10 text-center max-w-2xl px-6 mt-auto mb-14">
        <h2 className="text-2xl sm:text-4xl font-extrabold text-[#FFB703] tracking-tight leading-tight drop-shadow-lg">
          БАЯР ХҮРГЭЕ! ТА ПУУЖИНГАА АМЖИЛТТАЙ ХӨӨРГӨЛӨӨ!
        </h2>
        <p className="text-sm sm:text-base text-[#FFF3B0] mt-3 leading-relaxed">
          Та төвийн хүчний хөдөлгөөний 6 шатыг бүрэн эзэмшиж, өөрийн пуужинг тогтвортой эллипс орбитдоо амжилттай орууллаа.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLab();
            }}
            className="py-3 px-6 rounded-xl bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-sm transition-colors cursor-pointer shadow-lg"
          >
            Орбит Лабораторид тоглох
          </button>
          <button
            type="button"
            onClick={() => {
              startRef.current = performance.now();
            }}
            className="inline-flex items-center gap-2 py-3 px-5 rounded-xl bg-[#121526]/85 border border-white/25 hover:border-[#FFB703] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Дахин хөөргөх
          </button>
        </div>
      </div>
    </div>
  );
}
