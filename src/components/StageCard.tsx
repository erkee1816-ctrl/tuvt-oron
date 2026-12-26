import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, XCircle, HelpCircle, ArrowRight } from 'lucide-react';
import type { StageData, QuizQuestion } from '../data/curriculum';
import { MathFormula, PhysicsTerm } from './MathText';

interface StageCardProps {
  stage: StageData;
  isUnlocked: boolean;
  onUnlockStage: (stageId: number) => void;
  onNextStage?: () => void;
  isLastStage?: boolean;
  onOpenLab?: () => void;
}

export function StageCard({
  stage,
  isUnlocked,
  onUnlockStage,
  onNextStage,
  isLastStage = false,
  onOpenLab,
}: StageCardProps) {
  const [expanded, setExpanded] = useState(stage.id === 1);
  const [visibleSteps, setVisibleSteps] = useState<number>(
    stage.id === 1 ? stage.derivationSteps.length : 1
  );

  // Track answers for each question inside this stage
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>({});
  const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, 'correct' | 'wrong'>>(() => {
    if (!isUnlocked) return {};
    const pre: Record<string, 'correct'> = {};
    stage.questions.forEach((q) => {
      pre[q.id] = 'correct';
    });
    return pre;
  });
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});

  const handleToggleDerivation = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (next && visibleSteps === 0) setVisibleSteps(1);
      return next;
    });
  };

  const checkAllSolved = (nextResults: Record<string, 'correct' | 'wrong'>) => {
    const allCorrect = stage.questions.every((q) => nextResults[q.id] === 'correct');
    if (allCorrect && !isUnlocked) {
      onUnlockStage(stage.id);
    }
  };

  const handleChoiceSelect = (q: QuizQuestion, choiceId: string) => {
    setSelectedChoices((prev) => ({ ...prev, [q.id]: choiceId }));
    const isCorrect = choiceId === q.correctChoiceId;
    setResults((prev) => {
      const next = { ...prev, [q.id]: isCorrect ? 'correct' : 'wrong' } as Record<
        string,
        'correct' | 'wrong'
      >;
      checkAllSolved(next);
      return next;
    });
  };

  const handleNumericCheck = (q: QuizQuestion, e: React.FormEvent) => {
    e.preventDefault();
    const raw = (numericInputs[q.id] ?? '').replace(',', '.').trim();
    const val = Number(raw);
    if (!raw || Number.isNaN(val)) {
      setResults((prev) => ({ ...prev, [q.id]: 'wrong' }));
      return;
    }
    const tol = q.tolerance ?? 0.05;
    const isCorrect = Math.abs(val - (q.correctNumber ?? 0)) <= tol;
    setResults((prev) => {
      const next = { ...prev, [q.id]: isCorrect ? 'correct' : 'wrong' } as Record<
        string,
        'correct' | 'wrong'
      >;
      checkAllSolved(next);
      return next;
    });
  };

  const solvedCount = stage.questions.filter((q) => results[q.id] === 'correct').length;

  return (
    <article
      id={`stage-${stage.id}`}
      className="rounded-2xl bg-white text-[#0B0D17] shadow-lg overflow-hidden scroll-mt-24 transition-shadow"
    >
      {/* Clean header area */}
      <div className="p-6 sm:p-8 border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] mb-2">
          <span>
            {stage.stageLabel} <span aria-hidden="true">·</span> Хэсэг: {stage.partName}
          </span>
          {isUnlocked && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#FB8500]" />
              Пуужинд угсрагдсан
            </span>
          )}
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-[#0B0D17] leading-snug tracking-tight">
          {stage.id}. {stage.title}
        </h3>
        <p className="text-sm text-[#475569] mt-1.5">{stage.subtitle}</p>

        <p className="text-[15px] leading-relaxed text-[#334155] mt-4 max-w-[70ch]">
          {stage.summary}
        </p>

        {/* Interactive glossary terms for this stage */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#475569]">
          <span className="text-xs font-medium text-[#64748B]">Гол нэр томьёо (хулганаа аваачина уу):</span>
          {stage.termIds.map((tid) => (
            <PhysicsTerm key={tid} termId={tid} variant="light" />
          ))}
        </div>
      </div>

      {/* Starting formula box + Golden derivation accordion button */}
      <div className="p-6 sm:p-8 bg-[#F8F9FA]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
          <div>
            <p className="text-xs font-semibold text-[#64748B]">Эхлэх физик тэгшитгэл</p>
            <p className="text-xs text-[#64748B] mt-0.5">{stage.startingEquationNote}</p>
          </div>

          <button
            type="button"
            onClick={handleToggleDerivation}
            aria-expanded={expanded}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {expanded ? 'Гаргалгааг хураах' : 'Гаргалгааг харах / Яаж гаргав?'}
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="rounded-xl bg-white border border-[#E2E8F0] px-4 py-4 light-math">
          <MathFormula latex={stage.startingEquation} display />
        </div>

        {/* Smooth Expandable Step-by-Step Derivation */}
        {expanded && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#475569] px-1">
              <span className="font-semibold">
                Алхамчилсан гаргалгаа ({Math.min(visibleSteps, stage.derivationSteps.length)} /{' '}
                {stage.derivationSteps.length})
              </span>
              {visibleSteps < stage.derivationSteps.length ? (
                <button
                  type="button"
                  onClick={() => setVisibleSteps(stage.derivationSteps.length)}
                  className="font-semibold text-[#B45309] hover:text-[#FB8500] underline cursor-pointer"
                >
                  Бүх алхмыг зэрэг харуулах
                </button>
              ) : (
                <span className="text-[#64748B]">Бүх алхам нээгдсэн</span>
              )}
            </div>

            {stage.derivationSteps.slice(0, visibleSteps).map((step, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border border-[#E2E8F0] p-4 sm:p-5 light-math"
              >
                <div className="flex items-baseline gap-2.5 mb-2">
                  <span className="text-xs font-mono font-semibold text-[#B45309] tabular-nums">
                    Алхам {idx + 1}.
                  </span>
                  <h4 className="text-sm font-bold text-[#0B0D17]">{step.title}</h4>
                </div>
                <div className="rounded-lg bg-[#F8F9FA] px-3 py-2 my-2 border border-[#E2E8F0]/70">
                  <MathFormula latex={step.latex} display />
                </div>
                <p className="text-sm leading-relaxed text-[#334155]">
                  <span className="font-semibold text-[#B45309]">Яагаад ингэж хувиргав? </span>
                  {step.why}
                </p>
              </div>
            ))}

            {visibleSteps < stage.derivationSteps.length && (
              <button
                type="button"
                onClick={() => setVisibleSteps((v) => v + 1)}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#FB8500] bg-[#FFF3B0]/35 hover:bg-[#FFF3B0]/65 text-[#0B0D17] font-semibold text-sm transition-colors cursor-pointer"
              >
                Дараагийн алхмыг харах ({visibleSteps + 1}-р алхам)
              </button>
            )}

            {/* Final Highlighted Result Box */}
            {visibleSteps >= stage.derivationSteps.length && (
              <div className="rounded-xl bg-[#0B0D17] text-white p-5 border border-[#FFB703]/60 dark-math">
                <p className="text-xs font-semibold text-[#FFB703] mb-1">
                  Эцсийн үндсэн томьёо
                </p>
                <MathFormula latex={stage.finalEquation} display />
              </div>
            )}
          </div>
        )}

        {/* Direct Post-Derivation Interactive Quiz */}
        <div className="mt-7 pt-6 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h4 className="text-base font-bold text-[#0B0D17]">
              Шалгах асуултууд ({stage.partName} хэсгийг нээх)
            </h4>
            <span className="text-xs font-semibold text-[#475569] tabular-nums">
              Зөв хариулсан: {solvedCount} / {stage.questions.length}
            </span>
          </div>

          <div className="space-y-4">
            {stage.questions.map((q, qi) => {
              const status = results[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-white border border-[#E2E8F0] p-4 sm:p-5"
                >
                  <p className="text-sm font-semibold text-[#0B0D17] leading-relaxed mb-3">
                    <span className="text-[#B45309] mr-1.5 tabular-nums">{qi + 1}.</span>
                    {q.prompt}
                  </p>

                  {q.type === 'choice' && q.options ? (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt) => {
                        const selected = selectedChoices[q.id] === opt.id;
                        const isRightOpt = isUnlocked && opt.id === q.correctChoiceId;
                        let cls =
                          'border-[#CBD5E1] bg-[#F8F9FA] text-[#0B0D17] hover:border-[#FFB703] hover:bg-[#FFF3B0]/30';
                        if (selected && status === 'correct') {
                          cls = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                        } else if (selected && status === 'wrong') {
                          cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                        } else if (isRightOpt) {
                          cls = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleChoiceSelect(q, opt.id)}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${cls}`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => handleNumericCheck(q, e)}
                      className="flex flex-wrap items-center gap-2.5"
                    >
                      <input
                        type="text"
                        inputMode="decimal"
                        value={
                          isUnlocked && !numericInputs[q.id]
                            ? String(q.correctNumber ?? '')
                            : numericInputs[q.id] ?? ''
                        }
                        onChange={(e) =>
                          setNumericInputs((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Хариугаа оруулна уу..."
                        className="w-44 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono tabular-nums text-[#0B0D17] bg-[#F8F9FA] focus:border-[#FB8500] focus:bg-white focus:outline-none"
                      />
                      {q.unit && (
                        <span className="text-xs font-medium text-[#64748B]">{q.unit}</span>
                      )}
                      <button
                        type="submit"
                        className="py-2 px-4 rounded-lg bg-[#0B0D17] hover:bg-[#1E293B] text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Шалгах
                      </button>
                      {q.hint && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowHint((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0B0D17] cursor-pointer ml-1"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          Зөвлөмж
                        </button>
                      )}
                    </form>
                  )}

                  {showHint[q.id] && q.hint && status !== 'correct' && (
                    <p className="mt-2.5 text-xs text-[#475569] bg-[#FFF3B0]/45 rounded-lg px-3 py-2 font-mono">
                      Зөвлөмж: {q.hint}
                    </p>
                  )}

                  {status === 'correct' && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 text-xs text-[#065F46] leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#059669]" />
                      <span>{q.explanationCorrect}</span>
                    </div>
                  )}

                  {status === 'wrong' && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs text-[#991B1B] leading-relaxed">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                      <span>{q.explanationWrong}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {isUnlocked && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFF3B0]/45 border border-[#FFB703] px-4 py-3">
              <p className="text-sm font-bold text-[#0B0D17]">
                Амжилттай! «{stage.partName}» хэсэг пуужинд угсрагдлаа.
              </p>
              {!isLastStage && onNextStage ? (
                <button
                  type="button"
                  onClick={onNextStage}
                  className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg bg-[#0B0D17] text-[#FFB703] font-semibold text-xs hover:bg-[#181C33] transition-colors cursor-pointer"
                >
                  Дараагийн шат руу
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                onOpenLab && (
                  <button
                    type="button"
                    onClick={onOpenLab}
                    className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg bg-[#0B0D17] text-[#FFB703] font-semibold text-xs hover:bg-[#181C33] transition-colors cursor-pointer"
                  >
                    Орбит Лаборатори нээх
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
