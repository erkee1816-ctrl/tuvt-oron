import React, { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

interface Chapter {
  title: string;
  subtitle: string;
  durationSec: number;
}

const CHAPTERS: Chapter[] = [
  {
    title: '1. Томьёоны гаргалгааг алхамчлан задлах',
    subtitle:
      'Шат бүр дээрх алтан шар «Гаргалгааг харах / Яаж гаргав?» товч дээр дарж томьёог нэг нэг алхмаар задалж, энгийн монгол тайлбараар нь ойлгоорой.',
    durationSec: 6,
  },
  {
    title: '2. Асуултад хариулж пуужин угсрах',
    subtitle:
      'Гаргалгаа бүрийн доорх ойлголтын ба тоон асуултуудыг зөв хариулснаар түлшний саваас эхлэн хөөргөх тавцан хүртэлх 6 хэсгийг цуглуулж угсарна.',
    durationSec: 6,
  },
  {
    title: '3. Орбит Лаборатори ба U_eff(r) график',
    subtitle:
      'Төв масс, анхны хурд, өнцөг ба зайн гулсуурыг хөдөлгөхөд RK4 хөдөлгүүр замыг бодит цагт зурж, U_eff(r) график дээр тойрог, эллипс, парабол, гиперболыг харуулна.',
    durationSec: 6,
  },
  {
    title: '4. «Орбитын Хүргэлт» мини-тоглоом',
    subtitle:
      'Хурд ба хөөргөх өнцгөө нарийн тохируулан гаригийг тойрон түлшний 3 эсийг цуглуулж, зорилтот сансрын станцтай зөөлөн залгаарай!',
    durationSec: 6,
  },
];

export function TutorialModal({ open, onClose }: TutorialModalProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0..1 within current chapter
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let lastTime = performance.now();
    let localProg = progress;
    let currentChapter = chapterIdx;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (playing) {
        const dur = CHAPTERS[currentChapter].durationSec;
        localProg += dt / dur;
        if (localProg >= 1) {
          localProg = 0;
          currentChapter = (currentChapter + 1) % CHAPTERS.length;
          setChapterIdx(currentChapter);
        }
        setProgress(localProg);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          drawTutorialScene(ctx, w, h, currentChapter, localProg, now / 1000);
        }
      }
      raf = requestAnimationFrame(renderFrame);
    };

    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, playing, chapterIdx]);

  if (!open) return null;

  const ch = CHAPTERS[chapterIdx];

  const handleSelectChapter = (idx: number) => {
    setChapterIdx(idx);
    setProgress(0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Заавар бичлэг"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-[#121526] border border-[#FFB703]/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#222742]">
          <div>
            <h2 className="text-base font-bold text-white">Төв Орбитон — Заавар бичлэг</h2>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              Хэсэг {chapterIdx + 1} / {CHAPTERS.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#181C33] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Animated Video Canvas */}
        <div className="relative bg-[#0B0D17]">
          <canvas
            ref={canvasRef}
            width={760}
            height={360}
            className="w-full h-auto block"
          />

          {/* Subtitle Bar */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0D17] via-[#0B0D17]/90 to-transparent px-6 pt-10 pb-4">
            <p className="text-sm font-bold text-[#FFB703] mb-1">{ch.title}</p>
            <p className="text-xs sm:text-sm text-[#F8F9FA] leading-relaxed max-w-2xl">
              {ch.subtitle}
            </p>
          </div>
        </div>

        {/* Player Controls */}
        <div className="px-5 py-4 bg-[#121526] border-t border-[#222742]">
          {/* Chapter Timeline */}
          <div className="grid grid-cols-4 gap-2 mb-3.5">
            {CHAPTERS.map((item, idx) => {
              const fill = idx < chapterIdx ? 1 : idx === chapterIdx ? progress : 0;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectChapter(idx)}
                  aria-label={item.title}
                  className="py-1 cursor-pointer group"
                >
                  <div className="h-1.5 w-full rounded-full bg-[#222742] overflow-hidden">
                    <div
                      className="h-full bg-[#FFB703] origin-left transition-none"
                      style={{ transform: `scaleX(${fill})` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectChapter((chapterIdx - 1 + CHAPTERS.length) % CHAPTERS.length)}
                className="p-2 rounded-lg bg-[#181C33] hover:bg-[#222742] text-white transition-colors cursor-pointer"
                aria-label="Өмнөх хэсэг"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-xs transition-colors cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Түр зогсоох' : 'Үргэлжлүүлэх'}
              </button>
              <button
                type="button"
                onClick={() => handleSelectChapter((chapterIdx + 1) % CHAPTERS.length)}
                className="p-2 rounded-lg bg-[#181C33] hover:bg-[#222742] text-white transition-colors cursor-pointer"
                aria-label="Дараагийн хэсэг"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded-lg border border-[#222742] hover:border-[#FFB703] text-xs font-semibold text-[#F8F9FA] transition-colors cursor-pointer"
            >
              Сургалтаа эхлүүлэх
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function drawTutorialScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chapter: number,
  prog: number,
  time: number
) {
  ctx.clearRect(0, 0, w, h);

  // Starfield backdrop
  ctx.fillStyle = '#0B0D17';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 45; i++) {
    const sx = (i * 197 + 43) % w;
    const sy = (i * 113 + 29) % (h - 70);
    const alpha = 0.25 + 0.35 * Math.sin(time * 1.5 + i);
    ctx.fillStyle = `rgba(255,243,176,${alpha})`;
    ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2);
  }

  // Soft grid lines
  ctx.strokeStyle = 'rgba(34, 39, 66, 0.55)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

  if (chapter === 0) {
    // Scene 1: Accordion formula card smoothly expanding step by step
    const cardX = 160;
    const cardY = 34;
    const cardW = 440;
    const baseH = 74;
    const openFrac = ease(prog * 1.6);
    const cardH = baseH + openFrac * 140;

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();

    // Starting equation bar
    ctx.fillStyle = '#0B0D17';
    ctx.font = 'bold 16px Manrope, sans-serif';
    ctx.fillText('μ = (m₁ m₂) / (m₁ + m₂)', cardX + 24, cardY + 42);

    // Golden button
    ctx.fillStyle = '#FFB703';
    roundRect(ctx, cardX + cardW - 168, cardY + 18, 146, 36, 9);
    ctx.fill();
    ctx.fillStyle = '#0B0D17';
    ctx.font = 'bold 12px Manrope, sans-serif';
    ctx.fillText('Гаргалгааг харах', cardX + cardW - 150, cardY + 40);

    // Animated revealed steps
    const steps = [
      'Алхам 1:  r̈ = r̈₁ − r̈₂ = f(r)(1/m₁ + 1/m₂)',
      'Алхам 2:  μ(r̈ − rθ̇²) = f(r)',
      'Алхам 3:  L = μr²θ̇ = const',
    ];
    steps.forEach((txt, i) => {
      const a = ease((prog - 0.18 - i * 0.18) * 3.5);
      if (a <= 0) return;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#F8F9FA';
      roundRect(ctx, cardX + 22, cardY + 84 + i * 40, cardW - 44, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#0B0D17';
      ctx.font = '500 13px IBM Plex Mono, monospace';
      ctx.fillText(txt, cardX + 36, cardY + 104 + i * 40);
      ctx.globalAlpha = 1;
    });

    // Animated pointer clicking button
    const px = cardX + cardW - 90 + (1 - ease(prog * 2.5)) * 120;
    const py = cardY + 36 + (1 - ease(prog * 2.5)) * 90;
    ctx.fillStyle = '#FB8500';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (chapter === 1) {
    // Scene 2: 6 rocket parts snapping together
    const cx = w / 2;
    const baseY = 238;
    const parts = [
      { y: baseY - 38, w: 46, h: 36, color: '#FFFFFF', label: '1. Түлш' },
      { y: baseY - 12, w: 66, h: 20, color: '#FFB703', label: '2. Хөдөлгүүр' },
      { y: baseY - 108, w: 46, h: 30, color: '#FFF3B0', label: '3. Удирдлага' },
      { y: baseY - 76, w: 50, h: 36, color: '#E2E8F0', label: '4. Их бие' },
      { y: baseY - 144, w: 46, h: 34, color: '#FB8500', label: '5. Толгой' },
      { y: baseY + 10, w: 120, h: 12, color: '#64748B', label: '6. Тавцан' },
    ];

    parts.forEach((p, idx) => {
      const a = ease((prog - idx * 0.12) * 4);
      if (a <= 0) return;
      ctx.globalAlpha = a;
      const slide = (1 - a) * -28;
      ctx.fillStyle = p.color;
      if (idx === 4) {
        ctx.beginPath();
        ctx.moveTo(cx, p.y + slide);
        ctx.lineTo(cx - p.w / 2, p.y + p.h + slide);
        ctx.lineTo(cx + p.w / 2, p.y + p.h + slide);
        ctx.closePath();
        ctx.fill();
      } else {
        roundRect(ctx, cx - p.w / 2, p.y + slide, p.w, p.h, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF3B0';
      ctx.font = '600 12px Manrope, sans-serif';
      const side = idx % 2 === 0 ? 1 : -1;
      ctx.textAlign = side > 0 ? 'left' : 'right';
      ctx.fillText(`✓ ${p.label}`, cx + side * 66, p.y + p.h / 2 + 4 + slide);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    });
  } else if (chapter === 2) {
    // Scene 3: Split view showing live elliptical orbit & U_eff curve
    const ox = 220;
    const oy = 150;
    ctx.strokeStyle = 'rgba(255, 183, 3, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ox + 26, oy, 118, 86, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Central planet
    ctx.fillStyle = '#FB8500';
    ctx.beginPath();
    ctx.arc(ox - 18, oy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(ox - 24, oy - 6, 6, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting spacecraft
    const ang = prog * Math.PI * 2 * 1.4;
    const sx = ox + 26 + 118 * Math.cos(ang);
    const sy = oy + 86 * Math.sin(ang);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();

    // Right side U_eff plot
    const gx = 420;
    const gy = 65;
    const gw = 260;
    const gh = 165;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // Curve U_eff = -1/r + 0.35/r^2
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const r = 0.55 + (i / 100) * 3.0;
      const u = -1 / r + 0.42 / (r * r);
      const px = gx + (i / 100) * gw;
      const py = gy + 45 - u * 125;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, Math.min(gy + gh, Math.max(gy, py)));
    }
    ctx.stroke();

    // Total energy line E
    const ey = gy + 95;
    ctx.strokeStyle = '#FFF3B0';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, ey);
    ctx.lineTo(gx + gw, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFF3B0';
    ctx.font = 'bold 12px IBM Plex Mono, monospace';
    ctx.fillText('E < 0 (Эллипс)', gx + 12, ey - 8);
    ctx.fillStyle = '#FFB703';
    ctx.fillText('U_eff(r)', gx + gw - 62, gy + 24);
  } else {
    // Scene 4: Mini-game slingshot + fuel cells + station docking
    const px = 270;
    const py = 152;
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 243, 176, 0.3)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Transfer curve
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(150, 170);
    ctx.bezierCurveTo(220, 40, 460, 40, 560, 150);
    ctx.stroke();
    ctx.setLineDash([]);

    // Fuel cells
    const cells = [
      { x: 260, y: 78 },
      { x: 375, y: 72 },
      { x: 478, y: 102 },
    ];
    cells.forEach((c, idx) => {
      const collected = prog > 0.25 + idx * 0.22;
      ctx.fillStyle = collected ? 'rgba(255,183,3,0.22)' : '#FFB703';
      ctx.beginPath();
      ctx.arc(c.x, c.y, collected ? 12 : 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Target station
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(560, 150, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(553, 143, 14, 14);
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 11px Manrope, sans-serif';
    ctx.fillText('Станц', 543, 188);

    // Moving rocket along bezier
    const t = Math.min(prog * 1.1, 1);
    const inv = 1 - t;
    const rx =
      inv * inv * inv * 150 +
      3 * inv * inv * t * 220 +
      3 * inv * t * t * 460 +
      t * t * t * 560;
    const ry =
      inv * inv * inv * 170 +
      3 * inv * inv * t * 40 +
      3 * inv * t * t * 40 +
      t * t * t * 150;
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
