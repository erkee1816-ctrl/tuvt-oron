import React, { useMemo, useState, useRef, useEffect } from 'react';
import katex from 'katex';
import { PHYSICS_GLOSSARY } from '../data/glossary';

interface MathProps {
  latex: string;
  className?: string;
  display?: boolean;
}

export function MathFormula({ latex, className = '', display = false }: MathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, display]);

  if (display) {
    return (
      <div
        className={`katex-display overflow-x-auto ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

interface PhysicsTermProps {
  termId: string;
  children?: React.ReactNode;
  variant?: 'light' | 'dark';
}

export function PhysicsTerm({ termId, children, variant = 'light' }: PhysicsTermProps) {
  const entry = PHYSICS_GLOSSARY[termId];
  const [open, setOpen] = useState(false);
  const [placeBelow, setPlaceBelow] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!entry) {
    return <span>{children}</span>;
  }

  const updatePlacement = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPlaceBelow(rect.top < 220);
    }
  };

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => {
        updatePlacement();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          updatePlacement();
          setOpen((v) => !v);
        }}
        onFocus={() => {
          updatePlacement();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        className={`inline font-semibold border-b border-dashed transition-colors cursor-help focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB703] ${
          variant === 'light'
            ? 'text-[#0B0D17] border-[#FB8500] hover:bg-[#FFF3B0]/70 rounded-xs px-0.5'
            : 'text-[#FFF3B0] border-[#FFB703] hover:bg-[#FFB703]/15 rounded-xs px-0.5'
        }`}
      >
        {children ?? entry.term}
      </button>

      {open && (
        <span
          role="tooltip"
          className={`absolute left-1/2 -translate-x-1/2 z-50 w-72 sm:w-80 rounded-xl bg-[#121526] text-[#F8F9FA] p-4 shadow-2xl border border-[#FFB703]/45 text-left pointer-events-none ${
            placeBelow ? 'top-full mt-2' : 'bottom-full mb-2'
          }`}
        >
          <span className="flex items-baseline justify-between gap-2 mb-1.5">
            <span className="text-sm font-bold text-[#FFB703]">{entry.term}</span>
            {entry.symbol && (
              <span className="font-mono text-xs text-[#FFF3B0]/85">{entry.symbol}</span>
            )}
          </span>
          <span className="block text-xs leading-relaxed text-[#E2E8F0] mb-2">
            {entry.shortDef}
          </span>
          <span className="block text-xs leading-relaxed text-[#FFF3B0] bg-[#181C33] rounded-lg p-2.5 border border-[#222742]">
            <span className="font-semibold text-[#FFB703]">Энгийн зүйрлэл: </span>
            {entry.analogy}
          </span>
        </span>
      )}
    </span>
  );
}
