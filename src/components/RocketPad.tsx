import React from 'react';
import { Check, Lock, Rocket, RotateCcw } from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';

interface RocketPadProps {
  unlockedStages: number[];
  activeStageId: number;
  onSelectStage: (stageId: number) => void;
  onLaunch: () => void;
  onReset: () => void;
}

export function RocketPad({
  unlockedStages,
  activeStageId,
  onSelectStage,
  onLaunch,
  onReset,
}: RocketPadProps) {
  const has = (id: number) => unlockedStages.includes(id);
  const progressCount = unlockedStages.length;
  const allComplete = progressCount === CURRICULUM_STAGES.length;

  return (
    <aside className="rounded-2xl bg-[#121526] border border-[#222742] p-5 lg:sticky lg:top-20">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-white leading-tight">Пуужин угсрах тавцан</h2>
          <p className="text-xs text-[#94A3B8] mt-1 tabular-nums">
            Угсрагдсан хэсэг: <span className="text-[#FFB703] font-semibold">{progressCount} / 6</span>
          </p>
        </div>
        {progressCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            title="Ахиц дахин эхлүүлэх"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#181C33] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-[#222742] rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-gradient-to-r from-[#FFB703] to-[#FB8500] transition-transform duration-500 origin-left"
          style={{ transform: `scaleX(${progressCount / 6})` }}
        />
      </div>

      {/* Custom 2D SVG Rocket Blueprint / Assembly */}
      <div className="relative rounded-xl bg-[#0B0D17] border border-[#222742] p-4 flex items-center justify-center mb-5 overflow-hidden">
        <svg
          viewBox="0 0 240 340"
          className="w-full max-w-[210px] h-auto"
          role="img"
          aria-label="Төв Орбитон пуужингийн угсралтын зураг"
        >
          <defs>
            <linearGradient id="goldBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FB8500" />
              <stop offset="50%" stopColor="#FFB703" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="whiteHull" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="42%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id="flameGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="45%" stopColor="#FFB703" />
              <stop offset="100%" stopColor="#FB8500" stopOpacity="0" />
            </linearGradient>
            <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#1E243B"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>

          {/* Subtle Blueprint Coordinate Grid */}
          <rect x="0" y="0" width="240" height="340" fill="url(#bpGrid)" />

          {/* Ghost outline of entire rocket so user sees target silhouette */}
          <g stroke="#2E3659" strokeWidth="1.2" strokeDasharray="4 4" fill="none">
            <path d="M120 24 C102 48 92 78 92 102 L148 102 C148 78 138 48 120 24 Z" />
            <rect x="92" y="104" width="56" height="40" rx="2" />
            <rect x="88" y="146" width="64" height="58" rx="3" />
            <rect x="92" y="206" width="56" height="58" rx="2" />
            <path d="M92 266 L72 288 L92 288 Z" />
            <path d="M148 266 L168 288 L148 288 Z" />
            <path d="M100 266 L94 290 L146 290 L140 266 Z" />
            <rect x="44" y="294" width="152" height="14" rx="2" />
          </g>

          {/* Part 6: Launch Pad */}
          {has(6) && (
            <g className="animate-part-snap">
              <rect x="42" y="294" width="156" height="14" rx="2" fill="#334155" stroke="#FFB703" strokeWidth="1.2" />
              <rect x="52" y="308" width="16" height="16" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              <rect x="172" y="308" width="16" height="16" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              <line x1="60" y1="294" x2="60" y2="232" stroke="#FFB703" strokeWidth="2.5" />
              <line x1="60" y1="238" x2="90" y2="238" stroke="#FFB703" strokeWidth="2" />
              <line x1="180" y1="294" x2="180" y2="245" stroke="#475569" strokeWidth="2.5" />
              <rect x="42" y="294" width="156" height="3" fill="#FFB703" />
              {/* Ready ignition shimmer */}
              {allComplete && (
                <ellipse cx="120" cy="306" rx="26" ry="9" fill="url(#flameGrad)" />
              )}
            </g>
          )}

          {/* Part 2: Engine Thrusters */}
          {has(2) && (
            <g className="animate-part-snap">
              <path d="M92 252 L66 288 L92 284 Z" fill="url(#goldBody)" stroke="#0B0D17" strokeWidth="1" />
              <path d="M148 252 L174 288 L148 284 Z" fill="url(#goldBody)" stroke="#0B0D17" strokeWidth="1" />
              <path d="M100 264 L92 292 L114 292 L112 264 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
              <path d="M128 264 L126 292 L148 292 L140 264 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
              <path d="M113 264 L110 293 L130 293 L127 264 Z" fill="#64748B" stroke="#FFB703" strokeWidth="1" />
              <rect x="92" y="260" width="56" height="6" fill="#1E293B" />
            </g>
          )}

          {/* Part 1: Fuel Tank */}
          {has(1) && (
            <g className="animate-part-snap">
              <rect x="92" y="206" width="56" height="54" rx="2" fill="url(#whiteHull)" stroke="#0B0D17" strokeWidth="1" />
              <rect x="92" y="224" width="56" height="12" fill="url(#goldBody)" />
              <line x1="106" y1="206" x2="106" y2="260" stroke="#94A3B8" strokeWidth="1" />
              <line x1="134" y1="206" x2="134" y2="260" stroke="#94A3B8" strokeWidth="1" />
            </g>
          )}

          {/* Part 4: Fuselage & Heat Shield */}
          {has(4) && (
            <g className="animate-part-snap">
              <rect x="88" y="146" width="64" height="58" rx="3" fill="url(#whiteHull)" stroke="#0B0D17" strokeWidth="1" />
              <rect x="88" y="146" width="64" height="7" fill="#1E293B" />
              <rect x="88" y="197" width="64" height="7" fill="#1E293B" />
              {/* Heat shield tiles band */}
              <rect x="94" y="158" width="52" height="32" rx="2" fill="#0F172A" stroke="#FFB703" strokeWidth="1" />
              <line x1="94" y1="174" x2="146" y2="174" stroke="#334155" strokeWidth="1" />
              <line x1="111" y1="158" x2="111" y2="190" stroke="#334155" strokeWidth="1" />
              <line x1="129" y1="158" x2="129" y2="190" stroke="#334155" strokeWidth="1" />
              <circle cx="120" cy="174" r="7" fill="#1E293B" stroke="#FFB703" strokeWidth="1.5" />
            </g>
          )}

          {/* Part 3: Avionics & Guidance */}
          {has(3) && (
            <g className="animate-part-snap">
              <rect x="92" y="104" width="56" height="40" rx="2" fill="url(#whiteHull)" stroke="#0B0D17" strokeWidth="1" />
              <rect x="92" y="104" width="56" height="5" fill="#FB8500" />
              <circle cx="120" cy="126" r="10" fill="#0B0D17" stroke="#FFB703" strokeWidth="2" />
              <circle cx="120" cy="126" r="4" fill="#FFF3B0" />
            </g>
          )}

          {/* Part 5: Payload Fairing */}
          {has(5) && (
            <g className="animate-part-snap">
              <path
                d="M120 22 C102 48 92 78 92 102 L148 102 C148 78 138 48 120 22 Z"
                fill="url(#goldBody)"
                stroke="#0B0D17"
                strokeWidth="1"
              />
              <path d="M120 22 C115 44 113 76 113 102" fill="none" stroke="#FFF3B0" strokeWidth="1.5" strokeOpacity="0.8" />
              <circle cx="120" cy="70" r="5" fill="#0B0D17" />
              <rect x="118.5" y="12" width="3" height="12" fill="#FFF3B0" />
            </g>
          )}
        </svg>
      </div>

      {/* Stage checklist */}
      <ul className="space-y-1.5 mb-5">
        {CURRICULUM_STAGES.map((stage) => {
          const unlocked = has(stage.id);
          const isCurrent = activeStageId === stage.id;
          return (
            <li key={stage.id}>
              <button
                type="button"
                onClick={() => onSelectStage(stage.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#181C33] text-white border border-[#FFB703]/60'
                    : 'hover:bg-[#181C33]/70 text-[#CBD5E1] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${
                      unlocked
                        ? 'bg-[#FFB703] text-[#0B0D17]'
                        : 'bg-[#222742] text-[#64748B]'
                    }`}
                  >
                    {unlocked ? <Check className="w-3 h-3 stroke-[3]" /> : <Lock className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate font-medium">
                    {stage.id}. {stage.partName}
                  </span>
                </span>
                <span className={`shrink-0 text-[11px] font-medium ${unlocked ? 'text-[#FFB703]' : 'text-[#64748B]'}`}>
                  {unlocked ? 'Бэлэн' : 'Түгжээтэй'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Launch Action */}
      {allComplete ? (
        <button
          type="button"
          onClick={onLaunch}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FFB703] to-[#FB8500] text-[#0B0D17] font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:brightness-110 transition-all cursor-pointer"
        >
          <Rocket className="w-4 h-4" />
          Пуужинг хөөргөх!
        </button>
      ) : (
        <p className="text-xs text-[#94A3B8] leading-relaxed text-center px-2">
          Шат бүрийн асуултуудыг зөв хариулж 6 хэсгийг бүгдийг нь угсарсны дараа пуужинг хөөргөнө.
        </p>
      )}
    </aside>
  );
}
