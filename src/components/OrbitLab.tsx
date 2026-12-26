import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Play, Pause, RotateCcw, Target, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';
import { EffectivePotentialPlot } from './EffectivePotentialPlot';
import { PhysicsTerm } from './MathText';

type LabMode = 'sandbox' | 'game';
type CraftShape = 'rocket' | 'delta' | 'satellite';

interface SimState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

interface MissionConfig {
  id: number;
  title: string;
  desc: string;
  gm: number;
  startR: number;
  stationR: number;
  stationAngleDeg: number;
  suggestedSpeed: number;
  suggestedAngle: number;
  maxDockSpeed: number;
  fuelCells: { r: number; angleDeg: number }[];
}

const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: 'Даалгавар 1: Анхны тойрог шилжилт',
    desc: 'Гаригийн таталцлыг ашиглан 3 түлшний эсийг цуглуулж, зорилтот станцын цагирагт зөөлөн залгаарай.',
    gm: 18000,
    startR: 115,
    stationR: 185,
    stationAngleDeg: 180,
    suggestedSpeed: 13.9,
    suggestedAngle: 0,
    maxDockSpeed: 18.5,
    fuelCells: [
      { r: 128, angleDeg: 55 },
      { r: 154, angleDeg: 112 },
      { r: 176, angleDeg: 152 },
    ],
  },
  {
    id: 2,
    title: 'Даалгавар 2: Хоманны эллипс маневр',
    desc: 'Илүү өндөр орбитод байгаа станц руу хурд ба өнцгөө нарийн тохируулж оновчтой хүрээрэй.',
    gm: 21000,
    startR: 100,
    stationR: 212,
    stationAngleDeg: 180,
    suggestedSpeed: 17.0,
    suggestedAngle: 0,
    maxDockSpeed: 16.0,
    fuelCells: [
      { r: 118, angleDeg: 52 },
      { r: 162, angleDeg: 110 },
      { r: 198, angleDeg: 148 },
    ],
  },
  {
    id: 3,
    title: 'Даалгавар 3: Налуу өнцгийн slingshot',
    desc: 'Бага зэрэг налуу хөөрч таталцлын муруйлтаар бүх эсийг түүгээд дээд станцад залгаарай.',
    gm: 19500,
    startR: 110,
    stationR: 195,
    stationAngleDeg: 160,
    suggestedSpeed: 15.2,
    suggestedAngle: 12,
    maxDockSpeed: 19.0,
    fuelCells: [
      { r: 142, angleDeg: 48 },
      { r: 175, angleDeg: 95 },
      { r: 192, angleDeg: 132 },
    ],
  },
];

const CRAFT_COLORS = [
  { name: 'Нарны алт', hex: '#FFB703' },
  { name: 'Улбар шар', hex: '#FB8500' },
  { name: 'Цагаан титан', hex: '#FFFFFF' },
  { name: 'Плазм цэнхэр', hex: '#38BDF8' },
  { name: 'Номин', hex: '#10B981' },
];

const PLANET_RADIUS = 30;
const BASE_GM_UNIT = 18000;

function rk4Step(s: SimState, dt: number, gm: number): SimState {
  const deriv = (x: number, y: number, vx: number, vy: number) => {
    const r2 = x * x + y * y;
    const r3 = Math.max(r2 * Math.sqrt(r2), 1e-3);
    const inv = -gm / r3;
    return { dx: vx, dy: vy, dvx: inv * x, dvy: inv * y };
  };

  const k1 = deriv(s.x, s.y, s.vx, s.vy);
  const k2 = deriv(
    s.x + 0.5 * dt * k1.dx,
    s.y + 0.5 * dt * k1.dy,
    s.vx + 0.5 * dt * k1.dvx,
    s.vy + 0.5 * dt * k1.dvy
  );
  const k3 = deriv(
    s.x + 0.5 * dt * k2.dx,
    s.y + 0.5 * dt * k2.dy,
    s.vx + 0.5 * dt * k2.dvx,
    s.vy + 0.5 * dt * k2.dvy
  );
  const k4 = deriv(
    s.x + dt * k3.dx,
    s.y + dt * k3.dy,
    s.vx + dt * k3.dvx,
    s.vy + dt * k3.dvy
  );

  return {
    x: s.x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx),
    y: s.y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy),
    vx: s.vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx),
    vy: s.vy + (dt / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy),
    t: s.t + dt,
  };
}

function buildInitialState(r0: number, v0: number, alphaDeg: number): SimState {
  // Launch from (+r0, 0) moving mostly counter-clockwise (+y) tilted outward by alphaDeg
  const rad = (alphaDeg * Math.PI) / 180;
  return {
    x: r0,
    y: 0,
    vx: v0 * Math.sin(rad),
    vy: v0 * Math.cos(rad),
    t: 0,
  };
}

function predictOrbitPoints(r0: number, v0: number, alphaDeg: number, gm: number, steps = 280) {
  let st = buildInitialState(r0, v0, alphaDeg);
  const pts: { x: number; y: number }[] = [{ x: st.x, y: st.y }];
  for (let i = 0; i < steps; i++) {
    for (let sub = 0; sub < 3; sub++) {
      st = rk4Step(st, 0.08, gm);
    }
    const r = Math.hypot(st.x, st.y);
    if (r < PLANET_RADIUS || r > 580) break;
    pts.push({ x: st.x, y: st.y });
  }
  return pts;
}

export function OrbitLab() {
  const [mode, setMode] = useState<LabMode>('sandbox');

  // Sandbox physical parameters
  const [massMult, setMassMult] = useState(1.0); // multiplier for BASE_GM_UNIT
  const [r0, setR0] = useState(145);
  const [v0, setV0] = useState(12.2);
  const [alpha, setAlpha] = useState(0); // launch angle offset from tangent in degrees

  // Spacecraft customization
  const [craftShape, setCraftShape] = useState<CraftShape>('rocket');
  const [craftScale, setCraftScale] = useState(1.0);
  const [craftColor, setCraftColor] = useState('#FFB703');

  // Visualization toggles
  const [showVelocity, setShowVelocity] = useState(true);
  const [showForce, setShowForce] = useState(true);
  const [showArealSweep, setShowArealSweep] = useState(true);
  const [showPrediction, setShowPrediction] = useState(true);

  // Playback state
  const [running, setRunning] = useState(true);

  // Mini-game state
  const [missionIdx, setMissionIdx] = useState(0);
  const [gameV0, setGameV0] = useState(MISSIONS[0].suggestedSpeed);
  const [gameAlpha, setGameAlpha] = useState(MISSIONS[0].suggestedAngle);
  const [gameLaunched, setGameLaunched] = useState(false);
  const [gameResult, setGameResult] = useState<null | {
    status: 'win' | 'crash' | 'escaped' | 'fast';
    msg: string;
    collected: number;
  }>(null);
  const [collectedIds, setCollectedIds] = useState<number[]>([]);

  const activeMission = MISSIONS[missionIdx];
  const gm = mode === 'sandbox' ? massMult * BASE_GM_UNIT : activeMission.gm;
  const activeR0 = mode === 'sandbox' ? r0 : activeMission.startR;
  const activeV0 = mode === 'sandbox' ? v0 : gameV0;
  const activeAlpha = mode === 'sandbox' ? alpha : gameAlpha;

  // Derived analytical constants (exact Kleppner & Kolenkow formulas, mu = 1)
  const analytics = useMemo(() => {
    const st = buildInitialState(activeR0, activeV0, activeAlpha);
    const L = st.x * st.vy - st.y * st.vx;
    const E = 0.5 * (st.vx * st.vx + st.vy * st.vy) - gm / activeR0;
    const eccSq = Math.max(0, 1 + (2 * E * L * L) / (gm * gm));
    const eps = Math.sqrt(eccSq);
    const p = (L * L) / gm;

    let rMinTurn: number | null = null;
    let rMaxTurn: number | null = null;
    if (eps < 0.999) {
      rMinTurn = p / (1 + eps);
      rMaxTurn = p / (1 - eps);
    } else if (Math.abs(eps - 1) <= 0.001) {
      rMinTurn = p / 2;
    } else if (eps > 1) {
      rMinTurn = p / (1 + eps);
    }

    let orbitType = 'Эллипс орбит';
    let explanation =
      'Нийт энерги сөрөг (E < 0) тул сансрын хөлөг U_eff(r) энергийн хонхороос гарч чадахгүй бөгөөд r_min болон r_max хооронд үечлэн эргэнэ.';
    let accent = '#FFB703';

    if (eps < 0.04) {
      orbitType = 'Төгс тойрог орбит';
      explanation =
        'Хурд ба зай нь яг тэнцвэрийн цэгт (E ≈ U_eff,min) байгаа тул таталцлын хүч төвд тэмүүлэх хүчтэй тэнцэж, r зайн өөрчлөлт бараг тэг байна.';
      accent = '#10B981';
    } else if (E > 0.5 && eps > 1.03) {
      orbitType = 'Гипербол зугтах зам';
      explanation =
        'Нийт энерги эерэг (E > 0) тул хөлөг гаригийн таталцлын хонхороос бүрэн мултарч, хязгааргүй зайд тэгээс их хурдтайгаар нисэж одно.';
      accent = '#F97316';
    } else if (Math.abs(eps - 1) <= 0.03) {
      orbitType = 'Парабол зугтах зам';
      explanation =
        'Нийт энерги яг тэгтэй ойр (E ≈ 0, ε ≈ 1). Энэ нь таталцлаас мултрах хамгийн бага буюу хоёрдугаар сансрын хурд юм.';
      accent = '#FFF3B0';
    }

    const aSemi = E < -1e-4 ? -gm / (2 * E) : null;
    const period = aSemi ? 2 * Math.PI * Math.sqrt((aSemi * aSemi * aSemi) / gm) : null;

    return { L, E, eps, orbitType, explanation, accent, rMinTurn, rMaxTurn, period };
  }, [activeR0, activeV0, activeAlpha, gm]);

  // Live simulation ref & throttled telemetry state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SimState>(buildInitialState(r0, v0, alpha));
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  const sweepSamplesRef = useRef<{ x: number; y: number; t: number }[]>([]);
  const collectedRef = useRef<Set<number>>(new Set());
  const crashRef = useRef(false);

  const [telemetry, setTelemetry] = useState({
    r: r0,
    speed: v0,
    E: analytics.E,
    L: analytics.L,
    crashed: false,
  });

  const resetSimulation = useCallback(
    (startRunning = true) => {
      simRef.current = buildInitialState(activeR0, activeV0, activeAlpha);
      trailRef.current = [{ x: simRef.current.x, y: simRef.current.y }];
      sweepSamplesRef.current = [];
      collectedRef.current = new Set();
      crashRef.current = false;
      setCollectedIds([]);
      setGameResult(null);
      if (mode === 'game') {
        setGameLaunched(startRunning);
        setRunning(startRunning);
      } else {
        setRunning(startRunning);
      }
      setTelemetry({
        r: activeR0,
        speed: activeV0,
        E: analytics.E,
        L: analytics.L,
        crashed: false,
      });
    },
    [activeR0, activeV0, activeAlpha, analytics.E, analytics.L, mode]
  );

  // Reset sim cleanly when sandbox parameters or mission changes
  useEffect(() => {
    resetSimulation(mode === 'sandbox');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [massMult, r0, v0, alpha, mode, missionIdx]);

  // Reset game rocket to pad when player adjusts game sliders before launch
  useEffect(() => {
    if (mode === 'game' && !gameLaunched) {
      simRef.current = buildInitialState(activeMission.startR, gameV0, gameAlpha);
      trailRef.current = [{ x: simRef.current.x, y: simRef.current.y }];
    }
  }, [mode, gameLaunched, activeMission.startR, gameV0, gameAlpha]);

  // Precompute prediction polyline
  const predictionPts = useMemo(
    () => predictOrbitPoints(activeR0, activeV0, activeAlpha, gm, mode === 'game' ? 220 : 320),
    [activeR0, activeV0, activeAlpha, gm, mode]
  );

  // Main RK4 simulation loop + high-contrast aerospace Canvas rendering
  useEffect(() => {
    let raf = 0;
    let frameCount = 0;

    const loop = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = canvas.clientWidth;
          const ch = canvas.clientHeight;
          if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
            canvas.width = Math.floor(cw * dpr);
            canvas.height = Math.floor(ch * dpr);
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const cx = cw / 2;
          const cy = ch / 2;
          const scale = Math.min(cw, ch) / 520;

          // Step RK4 integrator with sub-stepping for high accuracy
          const isIntegrating =
            (mode === 'sandbox' && running && !crashRef.current) ||
            (mode === 'game' && gameLaunched && running && !gameResult);

          if (isIntegrating) {
            for (let sub = 0; sub < 8; sub++) {
              simRef.current = rk4Step(simRef.current, 0.025, gm);
              const sr = Math.hypot(simRef.current.x, simRef.current.y);

              // Planet impact check
              if (sr <= PLANET_RADIUS + 4) {
                crashRef.current = true;
                setRunning(false);
                if (mode === 'game') {
                  setGameResult({
                    status: 'crash',
                    msg: 'Пуужин гаригийн гадаргууд мөргөлдлөө! Анхны хурд эсвэл өнцгөө өөрчилж дахин оролдоорой.',
                    collected: collectedRef.current.size,
                  });
                }
                break;
              }

              // Mini-game fuel cell pickups & station docking check
              if (mode === 'game') {
                activeMission.fuelCells.forEach((fc, idx) => {
                  const fRad = (fc.angleDeg * Math.PI) / 180;
                  const fx = fc.r * Math.cos(fRad);
                  const fy = fc.r * Math.sin(fRad);
                  if (
                    !collectedRef.current.has(idx) &&
                    Math.hypot(simRef.current.x - fx, simRef.current.y - fy) < 22
                  ) {
                    collectedRef.current.add(idx);
                    setCollectedIds(Array.from(collectedRef.current));
                  }
                });

                const sRad = (activeMission.stationAngleDeg * Math.PI) / 180;
                const stX = activeMission.stationR * Math.cos(sRad);
                const stY = activeMission.stationR * Math.sin(sRad);
                const distToStation = Math.hypot(simRef.current.x - stX, simRef.current.y - stY);
                if (distToStation < 26) {
                  const spd = Math.hypot(simRef.current.vx, simRef.current.vy);
                  setRunning(false);
                  if (spd <= activeMission.maxDockSpeed) {
                    setGameResult({
                      status: 'win',
                      msg: `Гайхалтай! Та станцтай зөөлөн залгаж (${spd.toFixed(1)} м/с), ${collectedRef.current.size}/3 түлшний эс цуглууллаа!`,
                      collected: collectedRef.current.size,
                    });
                  } else {
                    setGameResult({
                      status: 'fast',
                      msg: `Станцад хэт хурдан (${spd.toFixed(1)} м/с) хүрлээ. Зөөлөн залгахын тулд ${activeMission.maxDockSpeed} м/с-ээс бага хурдтай ороорой.`,
                      collected: collectedRef.current.size,
                    });
                  }
                  break;
                }

                if (sr > 340) {
                  setRunning(false);
                  setGameResult({
                    status: 'escaped',
                    msg: 'Хөлөг орбитоос хэт холдлоо. Хурдаа бага зэрэг бууруулж дахин хөөргөөрэй.',
                    collected: collectedRef.current.size,
                  });
                  break;
                }
              }
            }

            trailRef.current.push({ x: simRef.current.x, y: simRef.current.y });
            if (trailRef.current.length > 420) trailRef.current.shift();

            sweepSamplesRef.current.push({
              x: simRef.current.x,
              y: simRef.current.y,
              t: simRef.current.t,
            });
            if (sweepSamplesRef.current.length > 36) sweepSamplesRef.current.shift();
          }

          // Clear deep space background
          ctx.fillStyle = '#0B0D17';
          ctx.fillRect(0, 0, cw, ch);

          // Crisp subtle starfield
          for (let i = 0; i < 65; i++) {
            const sx = (i * 193 + 31) % cw;
            const sy = (i * 127 + 53) % ch;
            ctx.fillStyle = i % 7 === 0 ? 'rgba(255,243,176,0.45)' : 'rgba(255,255,255,0.22)';
            ctx.fillRect(sx, sy, i % 9 === 0 ? 1.8 : 1.1, i % 9 === 0 ? 1.8 : 1.1);
          }

          // Subtle polar concentric reference rings
          ctx.strokeStyle = 'rgba(34, 39, 66, 0.7)';
          ctx.lineWidth = 1;
          [80, 140, 200, 260].forEach((rad) => {
            ctx.beginPath();
            ctx.arc(cx, cy, rad * scale, 0, Math.PI * 2);
            ctx.stroke();
          });

          const toCanvas = (px: number, py: number) => ({
            x: cx + px * scale,
            y: cy - py * scale,
          });

          // Kepler II Areal velocity sweep wedge (Sandbox)
          if (mode === 'sandbox' && showArealSweep && sweepSamplesRef.current.length > 2) {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            sweepSamplesRef.current.forEach((pt) => {
              const cp = toCanvas(pt.x, pt.y);
              ctx.lineTo(cp.x, cp.y);
            });
            ctx.closePath();
            ctx.fillStyle = 'rgba(255, 183, 3, 0.14)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 183, 3, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          // Prediction dashed trajectory
          if (showPrediction && predictionPts.length > 1) {
            ctx.beginPath();
            predictionPts.forEach((pt, idx) => {
              const cp = toCanvas(pt.x, pt.y);
              if (idx === 0) ctx.moveTo(cp.x, cp.y);
              else ctx.lineTo(cp.x, cp.y);
            });
            ctx.strokeStyle =
              mode === 'game' ? 'rgba(255, 243, 176, 0.38)' : 'rgba(255, 183, 3, 0.32)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 6]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Mini-game fuel cells & target station
          if (mode === 'game') {
            activeMission.fuelCells.forEach((fc, idx) => {
              const fRad = (fc.angleDeg * Math.PI) / 180;
              const fp = toCanvas(fc.r * Math.cos(fRad), fc.r * Math.sin(fRad));
              const got = collectedRef.current.has(idx);
              if (got) {
                ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(fp.x, fp.y, 10, 0, Math.PI * 2);
                ctx.stroke();
              } else {
                ctx.fillStyle = 'rgba(255, 183, 3, 0.25)';
                ctx.beginPath();
                ctx.arc(fp.x, fp.y, 14, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFB703';
                ctx.beginPath();
                ctx.moveTo(fp.x, fp.y - 8);
                ctx.lineTo(fp.x + 7, fp.y);
                ctx.lineTo(fp.x, fp.y + 8);
                ctx.lineTo(fp.x - 7, fp.y);
                ctx.closePath();
                ctx.fill();
              }
            });

            // Station
            const sRad = (activeMission.stationAngleDeg * Math.PI) / 180;
            const sp = toCanvas(
              activeMission.stationR * Math.cos(sRad),
              activeMission.stationR * Math.sin(sRad)
            );
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 24 * scale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            // Solar wings
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(sp.x - 16, sp.y - 3, 32, 6);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(sp.x - 6, sp.y - 6, 12, 12);
            ctx.fillStyle = '#10B981';
            ctx.font = 'bold 11px Manrope, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Зорилтот станц', sp.x, sp.y + 30);
            ctx.textAlign = 'left';
          }

          // Actual RK4 Trail
          if (trailRef.current.length > 1) {
            ctx.beginPath();
            trailRef.current.forEach((pt, idx) => {
              const cp = toCanvas(pt.x, pt.y);
              if (idx === 0) ctx.moveTo(cp.x, cp.y);
              else ctx.lineTo(cp.x, cp.y);
            });
            ctx.strokeStyle = '#FFB703';
            ctx.lineWidth = 2.6;
            ctx.stroke();
          }

          // Central Planet with subtle solar glow
          const grad = ctx.createRadialGradient(
            cx - 8 * scale,
            cy - 8 * scale,
            4 * scale,
            cx,
            cy,
            PLANET_RADIUS * scale * 1.35
          );
          grad.addColorStop(0, '#FFF3B0');
          grad.addColorStop(0.35, '#FFB703');
          grad.addColorStop(0.72, '#FB8500');
          grad.addColorStop(1, 'rgba(251, 133, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, PLANET_RADIUS * scale * 1.35, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.arc(cx, cy, PLANET_RADIUS * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFB703';
          ctx.beginPath();
          ctx.arc(cx - 5 * scale, cy - 5 * scale, PLANET_RADIUS * scale * 0.72, 0, Math.PI * 2);
          ctx.fill();

          // Spacecraft position & vectors
          const s = simRef.current;
          const craftPos = toCanvas(s.x, s.y);
          const sr = Math.hypot(s.x, s.y);
          const heading = Math.atan2(-s.vy, s.vx);

          if (showVelocity && !crashRef.current) {
            drawArrow(
              ctx,
              craftPos.x,
              craftPos.y,
              craftPos.x + s.vx * 2.5 * scale,
              craftPos.y - s.vy * 2.5 * scale,
              '#38BDF8',
              'v'
            );
          }

          if (showForce && sr > 1 && !crashRef.current) {
            const fMag = Math.min(55, (gm / (sr * sr)) * 45);
            const fx = (-s.x / sr) * fMag * scale;
            const fy = (s.y / sr) * fMag * scale;
            drawArrow(ctx, craftPos.x, craftPos.y, craftPos.x + fx, craftPos.y + fy, '#F43F5E', 'F');
          }

          // Draw customized spacecraft
          drawSpacecraft(ctx, craftPos.x, craftPos.y, heading, craftShape, craftScale, craftColor);

          // Update React telemetry readouts every 4 frames to avoid excessive re-renders
          frameCount++;
          if (frameCount % 4 === 0) {
            const spd = Math.hypot(s.vx, s.vy);
            const Enow = 0.5 * spd * spd - gm / Math.max(sr, 1);
            const Lnow = s.x * s.vy - s.y * s.vx;
            setTelemetry({
              r: sr,
              speed: spd,
              E: Enow,
              L: Lnow,
              crashed: crashRef.current,
            });
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [
    gm,
    running,
    mode,
    gameLaunched,
    gameResult,
    activeMission,
    showVelocity,
    showForce,
    showArealSweep,
    showPrediction,
    predictionPts,
    craftShape,
    craftScale,
    craftColor,
  ]);

  // Preset helper for Sandbox
  const applyPreset = (type: 'circle' | 'ellipse' | 'parabola' | 'hyperbola') => {
    setMode('sandbox');
    const currentGm = massMult * BASE_GM_UNIT;
    const vCirc = Math.sqrt(currentGm / r0);
    setAlpha(0);
    if (type === 'circle') setV0(Number(vCirc.toFixed(1)));
    if (type === 'ellipse') setV0(Number((vCirc * 1.18).toFixed(1)));
    if (type === 'parabola') setV0(Number((vCirc * Math.SQRT2).toFixed(1)));
    if (type === 'hyperbola') setV0(Number((vCirc * 1.62).toFixed(1)));
  };

  return (
    <section id="orbit-lab" className="py-16 scroll-mt-16">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#FFB703] mb-1.5">
              Бодит цагийн RK4 тоон интегратор
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Орбит Лаборатори
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 max-w-2xl">
              Параметрүүдийг өөрчилж <PhysicsTerm termId="effective_potential" variant="dark" /> болон{' '}
              <PhysicsTerm termId="eccentricity" variant="dark" /> хэрхэн орбитын хэлбэрийг тодорхойлж
              буйг шууд туршаарай.
            </p>
          </div>

          {/* Segmented mode switch */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#121526] border border-[#222742] shrink-0">
            <button
              type="button"
              onClick={() => setMode('sandbox')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'sandbox'
                  ? 'bg-[#FFB703] text-[#0B0D17]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Чөлөөт туршилт
            </button>
            <button
              type="button"
              onClick={() => setMode('game')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'game'
                  ? 'bg-[#FFB703] text-[#0B0D17]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              Орбитын Хүргэлт
            </button>
          </div>
        </div>

        {/* Main 2-Zone Console */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Canvas + U_eff Plot */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl bg-[#121526] border border-[#222742] overflow-hidden">
              {/* Top Canvas Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#222742]">
                <div className="flex items-center gap-2">
                  {mode === 'sandbox' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setRunning((r) => !r)}
                        className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-xs transition-colors cursor-pointer"
                      >
                        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {running ? 'Зогсоох' : 'Эхлүүлэх'}
                      </button>
                      <button
                        type="button"
                        onClick={() => resetSimulation(true)}
                        className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#181C33] hover:bg-[#222742] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Дахин
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => resetSimulation(true)}
                        className="inline-flex items-center gap-1.5 py-1.5 px-4 rounded-lg bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-xs transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {gameLaunched ? 'Дахин хөөргөх' : 'Хөлөг хөөргөх'}
                      </button>
                      <span className="text-xs font-semibold text-[#FFF3B0] tabular-nums ml-1">
                        Түлшний эс: {collectedIds.length} / 3
                      </span>
                    </>
                  )}
                </div>

                {/* Quick overlays */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#CBD5E1]">
                  <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showVelocity}
                      onChange={(e) => setShowVelocity(e.target.checked)}
                      className="accent-[#FFB703]"
                    />
                    Хурд (v)
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showForce}
                      onChange={(e) => setShowForce(e.target.checked)}
                      className="accent-[#FFB703]"
                    />
                    Хүч (F)
                  </label>
                  {mode === 'sandbox' && (
                    <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showArealSweep}
                        onChange={(e) => setShowArealSweep(e.target.checked)}
                        className="accent-[#FFB703]"
                      />
                      Талбай (dA)
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showPrediction}
                      onChange={(e) => setShowPrediction(e.target.checked)}
                      className="accent-[#FFB703]"
                    />
                    Урьдчилсан зам
                  </label>
                </div>
              </div>

              {/* Main HTML5 Canvas */}
              <div className="relative bg-[#0B0D17]">
                <canvas
                  ref={canvasRef}
                  className="w-full h-[380px] sm:h-[440px] block cursor-crosshair"
                />

                {/* Mini-game outcome overlay */}
                {mode === 'game' && gameResult && (
                  <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#121526]/95 border border-[#FFB703]/60 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xl">
                    <div className="flex items-start gap-2.5 max-w-lg">
                      {gameResult.status === 'win' ? (
                        <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-[#FFB703] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-bold text-white">
                          {gameResult.status === 'win' ? 'Даалгавар амжилттай!' : 'Дахин оролдоорой'}
                        </p>
                        <p className="text-xs text-[#CBD5E1] mt-0.5">{gameResult.msg}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGameLaunched(false);
                          setGameResult(null);
                          resetSimulation(false);
                        }}
                        className="py-2 px-3.5 rounded-lg bg-[#181C33] hover:bg-[#222742] text-white text-xs font-semibold cursor-pointer"
                      >
                        Засах
                      </button>
                      {gameResult.status === 'win' && missionIdx < MISSIONS.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = missionIdx + 1;
                            setMissionIdx(next);
                            setGameV0(MISSIONS[next].suggestedSpeed);
                            setGameAlpha(MISSIONS[next].suggestedAngle);
                            setGameLaunched(false);
                            setGameResult(null);
                          }}
                          className="py-2 px-4 rounded-lg bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] text-xs font-bold cursor-pointer"
                        >
                          Дараагийн даалгавар
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {telemetry.crashed && mode === 'sandbox' && (
                  <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#FEF2F2]/95 border border-[#DC2626] px-4 py-3 flex items-center justify-between gap-3 text-[#991B1B]">
                    <span className="text-xs font-bold">
                      Хөлөг гаригт уналаа! Анхны хурд v₀-г ихэсгэх эсвэл өнцгөө засна уу.
                    </span>
                    <button
                      type="button"
                      onClick={() => resetSimulation(true)}
                      className="py-1.5 px-3 rounded-lg bg-[#991B1B] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Дахин эхлүүлэх
                    </button>
                  </div>
                )}
              </div>

              {/* Numeric telemetry ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#222742] border-t border-[#222742] bg-[#121526]">
                <div className="px-4 py-3">
                  <p className="text-[11px] text-[#94A3B8]">Одоогийн зай (r)</p>
                  <p className="text-base font-mono font-semibold text-white tabular-nums">
                    {telemetry.r.toFixed(1)}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] text-[#94A3B8]">Хурд (v)</p>
                  <p className="text-base font-mono font-semibold text-[#38BDF8] tabular-nums">
                    {telemetry.speed.toFixed(2)}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] text-[#94A3B8]">Эксцентриситет (ε)</p>
                  <p className="text-base font-mono font-semibold text-[#FFB703] tabular-nums">
                    {analytics.eps.toFixed(3)}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] text-[#94A3B8]">Эргэлтийн үе (T)</p>
                  <p className="text-base font-mono font-semibold text-[#FFF3B0] tabular-nums">
                    {analytics.period ? `${analytics.period.toFixed(1)} с` : 'Зугтана'}
                  </p>
                </div>
              </div>
            </div>

            {/* Synchronized U_eff(r) Graph + Live Explanation Box */}
            <div className="grid md:grid-cols-12 gap-4">
              <div className="md:col-span-7">
                <EffectivePotentialPlot
                  gm={gm}
                  L={analytics.L}
                  E={analytics.E}
                  currentR={telemetry.r}
                  rMinTurn={analytics.rMinTurn}
                  rMaxTurn={analytics.rMaxTurn}
                />
              </div>
              <div className="md:col-span-5 rounded-xl bg-white text-[#0B0D17] p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#64748B] mb-1">
                    Орбитын бодит цагийн тайлбар
                  </p>
                  <h3 className="text-lg font-extrabold text-[#0B0D17] flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: analytics.accent }}
                    />
                    {analytics.orbitType}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed mt-2.5">
                    {analytics.explanation}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Нийт энерги (E)</span>
                    <span className="font-semibold text-[#0B0D17]">{analytics.E.toFixed(1)}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Өнцгийн момент (L)</span>
                    <span className="font-semibold text-[#0B0D17]">{analytics.L.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Parameter Controls & Spacecraft Customizer */}
          <div className="lg:col-span-4 space-y-4">
            {mode === 'sandbox' ? (
              <div className="rounded-2xl bg-[#121526] border border-[#222742] p-5 space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2.5">Хурдан загвар сонгох</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyPreset('circle')}
                      className="py-2 px-3 rounded-lg bg-[#181C33] hover:bg-[#FFB703] hover:text-[#0B0D17] text-xs font-semibold text-[#F8F9FA] transition-colors cursor-pointer"
                    >
                      Тойрог (ε=0)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('ellipse')}
                      className="py-2 px-3 rounded-lg bg-[#181C33] hover:bg-[#FFB703] hover:text-[#0B0D17] text-xs font-semibold text-[#F8F9FA] transition-colors cursor-pointer"
                    >
                      Эллипс (E&lt;0)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('parabola')}
                      className="py-2 px-3 rounded-lg bg-[#181C33] hover:bg-[#FFB703] hover:text-[#0B0D17] text-xs font-semibold text-[#F8F9FA] transition-colors cursor-pointer"
                    >
                      Парабол (E=0)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('hyperbola')}
                      className="py-2 px-3 rounded-lg bg-[#181C33] hover:bg-[#FFB703] hover:text-[#0B0D17] text-xs font-semibold text-[#F8F9FA] transition-colors cursor-pointer"
                    >
                      Гипербол (E&gt;0)
                    </button>
                  </div>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#222742]">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Төв гаригийн масс (M)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{massMult.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.2}
                      step={0.05}
                      value={massMult}
                      onChange={(e) => setMassMult(Number(e.target.value))}
                      className="solar-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Анхны хурд (v₀)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{v0.toFixed(1)} м/с</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={24}
                      step={0.1}
                      value={v0}
                      onChange={(e) => setV0(Number(e.target.value))}
                      className="solar-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Хөөргөх өнцөг (α)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{alpha}°</span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      step={1}
                      value={alpha}
                      onChange={(e) => setAlpha(Number(e.target.value))}
                      className="solar-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Анхны зай (r₀)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{r0} нэгж</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={215}
                      step={1}
                      value={r0}
                      onChange={(e) => setR0(Number(e.target.value))}
                      className="solar-slider"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Mini-Game Mission Panel */
              <div className="rounded-2xl bg-[#121526] border border-[#FFB703]/45 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#FFB703] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Орбитын Хүргэлт
                  </h3>
                  <div className="flex gap-1">
                    {MISSIONS.map((m, i) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMissionIdx(i);
                          setGameV0(m.suggestedSpeed);
                          setGameAlpha(m.suggestedAngle);
                          setGameLaunched(false);
                          setGameResult(null);
                        }}
                        className={`w-7 h-7 rounded-md text-xs font-bold cursor-pointer ${
                          missionIdx === i
                            ? 'bg-[#FFB703] text-[#0B0D17]'
                            : 'bg-[#181C33] text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {m.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-white">{activeMission.title}</p>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed mt-1">
                    {activeMission.desc}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] mt-2">
                    Аюулгүй залгах дээд хурд:{' '}
                    <span className="font-mono text-[#10B981]">
                      ≤ {activeMission.maxDockSpeed} м/с
                    </span>
                  </p>
                </div>

                <div className="space-y-4 pt-3 border-t border-[#222742]">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Хөөргөх хурд (v₀)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{gameV0.toFixed(1)} м/с</span>
                    </div>
                    <input
                      type="range"
                      min={9}
                      max={22}
                      step={0.1}
                      value={gameV0}
                      onChange={(e) => {
                        setGameV0(Number(e.target.value));
                        setGameLaunched(false);
                        setGameResult(null);
                      }}
                      className="solar-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#CBD5E1] font-medium">Хөөргөх өнцөг (α)</span>
                      <span className="font-mono text-[#FFB703] tabular-nums">{gameAlpha}°</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={35}
                      step={1}
                      value={gameAlpha}
                      onChange={(e) => {
                        setGameAlpha(Number(e.target.value));
                        setGameLaunched(false);
                        setGameResult(null);
                      }}
                      className="solar-slider"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => resetSimulation(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#FFB703] hover:bg-[#FB8500] text-[#0B0D17] font-bold text-sm transition-colors cursor-pointer"
                  >
                    Хөлөг хөөргөх!
                  </button>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    Зарчим: <PhysicsTerm termId="hohmann_transfer" variant="dark" /> ашиглан хамгийн
                    бага түлшээр эллипс нум үүсгэж станцад хүрнэ.
                  </p>
                </div>
              </div>
            )}

            {/* Spacecraft Customizer Card */}
            <div className="rounded-2xl bg-[#121526] border border-[#222742] p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">Хөлгөө өөрийнхөөрөө тохируулах</h3>

              <div>
                <p className="text-xs text-[#94A3B8] mb-2">Хэлбэр</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'rocket' as CraftShape, label: 'Пуужин' },
                    { id: 'delta' as CraftShape, label: 'Гурвалжин' },
                    { id: 'satellite' as CraftShape, label: 'Дагуул' },
                  ].map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => setCraftShape(sh.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                        craftShape === sh.id
                          ? 'bg-[#181C33] text-[#FFB703] border-[#FFB703]'
                          : 'bg-[#0B0D17] text-[#CBD5E1] border-[#222742] hover:border-[#475569]'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#94A3B8]">Хэмжээ</span>
                  <span className="font-mono text-[#FFB703] tabular-nums">{craftScale.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.1}
                  value={craftScale}
                  onChange={(e) => setCraftScale(Number(e.target.value))}
                  className="solar-slider"
                />
              </div>

              <div>
                <p className="text-xs text-[#94A3B8] mb-2">Өнгө</p>
                <div className="flex items-center gap-2.5">
                  {CRAFT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      aria-label={c.name}
                      onClick={() => setCraftColor(c.hex)}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        craftColor === c.hex
                          ? 'ring-2 ring-offset-2 ring-offset-[#121526] ring-[#FFB703] scale-110'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  label: string
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 7 * Math.cos(angle - 0.45), y2 - 7 * Math.sin(angle - 0.45));
  ctx.lineTo(x2 - 7 * Math.cos(angle + 0.45), y2 - 7 * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();

  ctx.font = 'bold 11px IBM Plex Mono, monospace';
  ctx.fillText(label, x2 + Math.cos(angle) * 8 - 3, y2 + Math.sin(angle) * 8 + 4);
}

function drawSpacecraft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  shape: CraftShape,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (shape === 'rocket') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(4, -5);
    ctx.lineTo(-9, -5);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-12, 9);
    ctx.lineTo(-9, 5);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0B0D17';
    ctx.beginPath();
    ctx.arc(1, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'delta') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-3, -13, 6, 26);
    ctx.fillStyle = color;
    ctx.fillRect(-6, -5, 12, 10);
    ctx.strokeStyle = '#0B0D17';
    ctx.lineWidth = 1;
    ctx.strokeRect(-6, -5, 12, 10);
  }
  ctx.restore();
}
