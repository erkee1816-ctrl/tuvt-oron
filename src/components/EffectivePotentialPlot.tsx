import React, { useMemo } from 'react';

interface EffectivePotentialPlotProps {
  gm: number;       // G * M (scaled simulation units, mu = 1)
  L: number;        // Angular momentum per unit mass (r^2 * theta_dot)
  E: number;        // Total specific mechanical energy
  currentR: number; // Current radial distance r(t)
  rMinTurn: number | null;
  rMaxTurn: number | null;
}

export function EffectivePotentialPlot({
  gm,
  L,
  E,
  currentR,
  rMinTurn,
  rMaxTurn,
}: EffectivePotentialPlotProps) {
  const width = 460;
  const height = 250;
  const pad = { top: 24, right: 20, bottom: 34, left: 50 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const data = useMemo(() => {
    // Characteristic minimum radius of U_eff if L > 0
    const rCirc = L * L > 1e-4 ? (L * L) / gm : 1.0;
    const uMin = L * L > 1e-4 ? -(gm * gm) / (2 * L * L) : -gm / 0.8;

    const rMaxPlot = Math.max(
      rCirc * 4.2,
      currentR * 1.45,
      rMaxTurn && rMaxTurn < 800 ? rMaxTurn * 1.25 : 0,
      240
    );
    const clampedRMax = Math.min(rMaxPlot, 950);
    const rMinPlot = Math.max(12, Math.min(rCirc * 0.38, currentR * 0.5));

    const uAbsScale = Math.max(Math.abs(uMin) * 1.45, Math.abs(E) * 1.6, 10);
    const yMin = -uAbsScale;
    const yMax = uAbsScale * 0.9;

    const xToSvg = (r: number) =>
      pad.left + ((r - rMinPlot) / (clampedRMax - rMinPlot)) * plotW;
    const yToSvg = (u: number) => {
      const clamped = Math.max(yMin, Math.min(yMax, u));
      return pad.top + ((yMax - clamped) / (yMax - yMin)) * plotH;
    };

    const samples = 160;
    let effPath = '';
    let gravPath = '';
    let centPath = '';

    for (let i = 0; i <= samples; i++) {
      const r = rMinPlot + (i / samples) * (clampedRMax - rMinPlot);
      const uGrav = -gm / r;
      const uCent = (L * L) / (2 * r * r);
      const uEff = uGrav + uCent;
      const sx = xToSvg(r);
      const syEff = yToSvg(uEff);
      const syGrav = yToSvg(uGrav);
      const syCent = yToSvg(uCent);

      effPath += `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${syEff.toFixed(1)} `;
      gravPath += `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${syGrav.toFixed(1)} `;
      centPath += `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${syCent.toFixed(1)} `;
    }

    const zeroY = yToSvg(0);
    const energyY = yToSvg(E);
    const curEff = -gm / Math.max(currentR, 1) + (L * L) / (2 * Math.max(currentR, 1) ** 2);
    const dotX = Math.max(pad.left, Math.min(pad.left + plotW, xToSvg(currentR)));
    const dotY = yToSvg(curEff);

    const turnMinValid =
      rMinTurn !== null && rMinTurn >= rMinPlot && rMinTurn <= clampedRMax ? xToSvg(rMinTurn) : null;
    const turnMaxValid =
      rMaxTurn !== null && rMaxTurn >= rMinPlot && rMaxTurn <= clampedRMax ? xToSvg(rMaxTurn) : null;

    return {
      effPath,
      gravPath,
      centPath,
      zeroY,
      energyY,
      dotX,
      dotY,
      turnMinValid,
      turnMaxValid,
      rMinPlot,
      clampedRMax,
      yMin,
      yMax,
      curEff,
    };
  }, [gm, L, E, currentR, rMinTurn, rMaxTurn, plotH, plotW]);

  return (
    <div className="rounded-xl bg-[#0B0D17] border border-[#222742] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-white">
          Эффектив потенциал энергийн график U_eff(r)
        </span>
        <span className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 bg-[#FFB703] inline-block" /> U_eff
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 border-t border-dashed border-[#FFF3B0] inline-block" /> E
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 border-t border-dotted border-[#64748B] inline-block" /> −GM/r
          </span>
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
        {/* Axes */}
        <line
          x1={pad.left}
          y1={pad.top}
          x2={pad.left}
          y2={pad.top + plotH}
          stroke="#334155"
          strokeWidth="1.2"
        />
        <line
          x1={pad.left}
          y1={pad.top + plotH}
          x2={pad.left + plotW}
          y2={pad.top + plotH}
          stroke="#334155"
          strokeWidth="1.2"
        />

        {/* Zero energy line U = 0 */}
        <line
          x1={pad.left}
          y1={data.zeroY}
          x2={pad.left + plotW}
          y2={data.zeroY}
          stroke="#475569"
          strokeWidth="1"
        />
        <text
          x={pad.left - 8}
          y={data.zeroY + 4}
          textAnchor="end"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
        >
          0
        </text>

        {/* Reference curves */}
        <path
          d={data.gravPath}
          fill="none"
          stroke="#475569"
          strokeWidth="1.2"
          strokeDasharray="2 3"
        />
        <path
          d={data.centPath}
          fill="none"
          stroke="#334155"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {/* Main U_eff(r) curve */}
        <path d={data.effPath} fill="none" stroke="#FFB703" strokeWidth="2.4" />

        {/* Total Energy E horizontal line */}
        <line
          x1={pad.left}
          y1={data.energyY}
          x2={pad.left + plotW}
          y2={data.energyY}
          stroke="#FFF3B0"
          strokeWidth="1.6"
          strokeDasharray="6 4"
        />
        <text
          x={pad.left + plotW - 4}
          y={Math.max(pad.top + 12, data.energyY - 6)}
          textAnchor="end"
          fill="#FFF3B0"
          fontSize="10"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          E = {E.toFixed(1)}
        </text>

        {/* Turning points */}
        {data.turnMinValid !== null && (
          <g>
            <line
              x1={data.turnMinValid}
              y1={data.energyY}
              x2={data.turnMinValid}
              y2={pad.top + plotH}
              stroke="#FB8500"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <circle cx={data.turnMinValid} cy={data.energyY} r="3.5" fill="#FB8500" />
            <text
              x={data.turnMinValid}
              y={pad.top + plotH + 14}
              textAnchor="middle"
              fill="#FB8500"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              r_min
            </text>
          </g>
        )}
        {data.turnMaxValid !== null && (
          <g>
            <line
              x1={data.turnMaxValid}
              y1={data.energyY}
              x2={data.turnMaxValid}
              y2={pad.top + plotH}
              stroke="#FB8500"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <circle cx={data.turnMaxValid} cy={data.energyY} r="3.5" fill="#FB8500" />
            <text
              x={data.turnMaxValid}
              y={pad.top + plotH + 14}
              textAnchor="middle"
              fill="#FB8500"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              r_max
            </text>
          </g>
        )}

        {/* Current radial position marker */}
        <line
          x1={data.dotX}
          y1={data.dotY}
          x2={data.dotX}
          y2={data.energyY}
          stroke="#38BDF8"
          strokeWidth="1.3"
          opacity="0.75"
        />
        <circle cx={data.dotX} cy={data.dotY} r="5.5" fill="#FFB703" stroke="#0B0D17" strokeWidth="1.5" />
        <circle cx={data.dotX} cy={data.energyY} r="4" fill="#FFFFFF" stroke="#0B0D17" strokeWidth="1.2" />

        {/* Axis labels */}
        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="11"
          fontFamily="Manrope, sans-serif"
        >
          Төвөөс алслах зай (r)
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="11"
          fontFamily="Manrope, sans-serif"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
        >
          Энерги
        </text>
      </svg>
    </div>
  );
}
