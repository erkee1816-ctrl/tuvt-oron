import React, { useEffect, useState } from 'react';
import { Play, ChevronDown, BookOpen, Compass, Rocket } from 'lucide-react';
import { CURRICULUM_STAGES } from './data/curriculum';
import { GLOSSARY_LIST } from './data/glossary';
import { RocketPad } from './components/RocketPad';
import { StageCard } from './components/StageCard';
import { TutorialModal } from './components/TutorialModal';
import { LaunchCelebration } from './components/LaunchCelebration';
import { OrbitLab } from './components/OrbitLab';
import { PhysicsTerm } from './components/MathText';

const STORAGE_KEY = 'tuv_orbiton_unlocked_stages_v1';
const HERO_BG_IMG = '/src/assets/images/hero_orbital_station_1798190434043.jpg';

export default function App() {
  const [unlockedStages, setUnlockedStages] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [activeStageId, setActiveStageId] = useState<number>(1);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unlockedStages));
    } catch {
      // Ignore storage quota issues
    }
  }, [unlockedStages]);

  const handleUnlockStage = (stageId: number) => {
    setUnlockedStages((prev) => {
      if (prev.includes(stageId)) return prev;
      const next = [...prev, stageId].sort((a, b) => a - b);
      if (next.length === CURRICULUM_STAGES.length) {
        // Trigger celebratory Grand Finale launch smoothly
        window.setTimeout(() => setLaunchOpen(true), 650);
      }
      return next;
    });
  };

  const handleResetProgress = () => {
    setUnlockedStages([]);
    setActiveStageId(1);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectStage = (stageId: number) => {
    setActiveStageId(stageId);
    scrollToSection(`stage-${stageId}`);
  };

  const filteredGlossary = GLOSSARY_LIST.filter((item) => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.term.toLowerCase().includes(q) ||
      item.shortDef.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#0B0D17] text-[#F8F9FA] flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0B0D17]/92 backdrop-blur-md border-b border-[#222742]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-extrabold tracking-tight text-[#FFB703] whitespace-nowrap shrink-0"
          >
            ТӨВ ОРБИТОН
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#CBD5E1]">
            <a
              href="#curriculum"
              className="hover:text-[#FFB703] transition-colors whitespace-nowrap shrink-0"
            >
              Сургалт
            </a>
            <a
              href="#orbit-lab"
              className="hover:text-[#FFB703] transition-colors whitespace-nowrap shrink-0"
            >
              Орбит Лаборатори
            </a>
            <a
              href="#glossary"
              className="hover:text-[#FFB703] transition-colors whitespace-nowrap shrink-0"
            >
              Нэр томьёо
            </a>
          </nav>

          {/* Zone 3: Single primary action button */}
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="inline-flex items-center gap-2 py-2 px-4 rounded-lg bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Заавар бичлэг үзэх
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Welcome Hero Section */}
        <section className="relative overflow-hidden border-b border-[#222742]">
          <img
            src={HERO_BG_IMG}
            alt="Төвийн хүчний алтан орбитын зураглал"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D17] via-[#0B0D17]/88 to-[#0B0D17]/35" />

          <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[#FFF3B0] mb-3">
                Клеппнер ба Коленков · Төвийн хүчний хөдөлгөөн
              </p>
              <h1
                className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Тавтай морил!{' '}
                <span className="text-[#FFB703]">Төв Орбитон станц</span>
              </h1>
              <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed mt-5 max-w-[58ch]">
                Гарагууд яагаад эллипсээр эргэж, хиймэл дагуул яагаад унадаггүйг{' '}
                <PhysicsTerm termId="central_force" variant="dark" />,{' '}
                <PhysicsTerm termId="angular_momentum" variant="dark" /> болон{' '}
                <PhysicsTerm termId="kepler_laws" variant="dark" />-ын тусламжтайгаар алхамчлан
                нээж, өөрийн пуужингаа угсран хөөргөөрэй.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('curriculum')}
                  className="inline-flex items-center gap-2 py-3 px-6 rounded-xl bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-sm transition-colors cursor-pointer shadow-lg"
                >
                  <BookOpen className="w-4 h-4" />
                  1-р шатнаас эхлэх
                </button>
                <button
                  type="button"
                  onClick={() => setTutorialOpen(true)}
                  className="inline-flex items-center gap-2 py-3 px-6 rounded-xl bg-[#121526]/90 border border-[#FFB703]/55 hover:border-[#FFB703] text-[#FFF3B0] font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Заавар бичлэг үзэх
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('orbit-lab')}
                  className="inline-flex items-center gap-2 py-3 px-5 rounded-xl bg-transparent hover:bg-[#181C33] text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#FFB703]" />
                  Орбит Лаборатори
                </button>
              </div>
            </div>

            {/* Clean unboxed summary strip */}
            <div className="mt-14 pt-6 border-t border-[#222742]/90 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl">
              <div>
                <p className="text-2xl font-mono font-bold text-[#FFB703] tabular-nums">6 шат</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">Пуужингийн бүрэн угсралт</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-bold text-white tabular-nums">24 алхам</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">Тайлбартай томьёоны гаргалгаа</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-bold text-white tabular-nums">RK4</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">Нарийвчлалтай орбитын симулятор</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-bold text-[#FFF3B0] tabular-nums">
                  {unlockedStages.length} / 6
                </p>
                <p className="text-xs text-[#94A3B8] mt-0.5">Таны одоогийн ахиц</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6-Stage Curriculum + Live Rocket Assembly Pad */}
        <section id="curriculum" className="py-16 border-b border-[#222742] scroll-mt-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#FFB703] mb-1.5">
                  Шатлалсан сургалт ба пуужин угсралт
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Төвийн хүчний хөдөлгөөний 6 шат
                </h2>
                <p className="text-sm text-[#94A3B8] mt-1.5 max-w-2xl">
                  Шат бүрийн «Гаргалгааг харах / Яаж гаргав?» товчийг дарж томьёог нэгбүрчлэн
                  ойлгоод, доорх асуултад хариулан пуужингийн эд ангийг нээгээрэй.
                </p>
              </div>

              {unlockedStages.length === 6 && (
                <button
                  type="button"
                  onClick={() => setLaunchOpen(true)}
                  className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-sm transition-colors shrink-0 cursor-pointer"
                >
                  <Rocket className="w-4 h-4" />
                  Хөөрөлтийг дахин үзэх
                </button>
              )}
            </div>

            {/* Mobile horizontal quick stage switcher */}
            <div className="flex lg:hidden gap-2 overflow-x-auto pb-4 mb-4">
              {CURRICULUM_STAGES.map((stage) => {
                const done = unlockedStages.includes(stage.id);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handleSelectStage(stage.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                      activeStageId === stage.id
                        ? 'bg-[#FFB703] text-[#0B0D17] border-[#FFB703]'
                        : done
                        ? 'bg-[#181C33] text-[#FFB703] border-[#FFB703]/40'
                        : 'bg-[#121526] text-[#CBD5E1] border-[#222742]'
                    }`}
                  >
                    {stage.id}-р шат {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Left: Crisp White Curriculum Stage Cards */}
              <div className="lg:col-span-8 space-y-8">
                {CURRICULUM_STAGES.map((stage, idx) => (
                  <div
                    key={stage.id}
                    onFocus={() => setActiveStageId(stage.id)}
                    onMouseEnter={() => setActiveStageId(stage.id)}
                  >
                    <StageCard
                      stage={stage}
                      isUnlocked={unlockedStages.includes(stage.id)}
                      onUnlockStage={handleUnlockStage}
                      isLastStage={idx === CURRICULUM_STAGES.length - 1}
                      onNextStage={
                        idx < CURRICULUM_STAGES.length - 1
                          ? () => handleSelectStage(CURRICULUM_STAGES[idx + 1].id)
                          : undefined
                      }
                      onOpenLab={() => scrollToSection('orbit-lab')}
                    />
                  </div>
                ))}
              </div>

              {/* Right: Live Sticky Rocket Assembly Pad */}
              <div className="lg:col-span-4">
                <RocketPad
                  unlockedStages={unlockedStages}
                  activeStageId={activeStageId}
                  onSelectStage={handleSelectStage}
                  onLaunch={() => setLaunchOpen(true)}
                  onReset={handleResetProgress}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Real-Time RK4 Orbit Laboratory & Mini-Game */}
        <div className="border-b border-[#222742]">
          <OrbitLab />
        </div>

        {/* Beginner-Friendly Mongolian Glossary Quick Explorer */}
        <section id="glossary" className="py-16 scroll-mt-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold text-[#FFB703] mb-1.5">
                  Ойлгоход хялбар тайлбар толь
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Физикийн үндсэн нэр томьёо
                </h2>
              </div>

              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Нэр томьёо хайх..."
                className="w-full sm:w-72 px-4 py-2.5 rounded-xl bg-[#121526] border border-[#222742] text-sm text-white placeholder-[#64748B] focus:border-[#FFB703] focus:outline-none"
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredGlossary.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-white text-[#0B0D17] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h3 className="text-base font-bold text-[#0B0D17]">{item.term}</h3>
                      {item.symbol && (
                        <span className="font-mono text-xs font-semibold text-[#B45309]">
                          {item.symbol}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mb-3">{item.category}</p>
                    <p className="text-sm text-[#334155] leading-relaxed">{item.shortDef}</p>
                  </div>
                  <p className="text-xs text-[#0B0D17] bg-[#FFF3B0]/45 rounded-lg p-3 mt-4 leading-relaxed">
                    <span className="font-bold text-[#B45309]">Энгийн зүйрлэл: </span>
                    {item.analogy}
                  </p>
                </div>
              ))}
            </div>
            {filteredGlossary.length === 0 && (
              <p className="text-center text-sm text-[#94A3B8] py-10">
                Хайлтад тохирох нэр томьёо олдсонгүй.
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#222742] bg-[#0B0D17] py-8">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>
            <span className="font-bold text-[#FFB703]">ТӨВ ОРБИТОН</span> · Д.Клеппнер, Р.Коленков
            — «Механикийн удиртгал» номын төвийн хүчний хөдөлгөөний бүлгээс сэдэвлэв.
          </p>
          <a
            href="#top"
            className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#FFB703] transition-colors"
          >
            Дээш буцах
            <ChevronDown className="w-3.5 h-3.5 rotate-180" />
          </a>
        </div>
      </footer>

      {/* Animated Tutorial Walkthrough Modal */}
      <TutorialModal open={tutorialOpen} onClose={() => setTutorialOpen(false)} />

      {/* Full-Screen Grand Finale Launch Celebration */}
      <LaunchCelebration
        open={launchOpen}
        onClose={() => setLaunchOpen(false)}
        onOpenLab={() => scrollToSection('orbit-lab')}
      />
    </div>
  );
}
