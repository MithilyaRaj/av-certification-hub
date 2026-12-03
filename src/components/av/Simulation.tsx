import { useEffect, useMemo, useRef, useState } from "react";
import top from "@/assets/av-top-cut.png.asset.json";
import { CRUISE, distanceAt, getScript, type Validation } from "@/lib/av/scenarios";
import type { ScenarioId } from "@/lib/av/store";
import { cn } from "@/lib/utils";

const PW = 1000;
const PH = 1700;
const EGO_Y = 1450;
const CAR_W = 58;
const CAR_H = 118;
const CROSS_Y = 820; // world position of the crosswalk
const mod = (a: number, n: number) => ((a % n) + n) % n;

const BUILDINGS = [
  { x: 40, w: 200, h: 170, side: "l" }, { x: 90, w: 150, h: 120, side: "l" },
  { x: 30, w: 210, h: 200, side: "l" }, { x: 760, w: 190, h: 150, side: "r" },
  { x: 770, w: 170, h: 210, side: "r" }, { x: 760, w: 200, h: 130, side: "r" },
];
const PERIOD = 300;

export function useSimClock(runKey: number) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [runKey]);
  return t;
}

export function Simulation({ scenario, backup, validation, t }: { scenario: ScenarioId; backup: boolean; validation: Validation; t: number }) {
  const script = useMemo(() => getScript(scenario, backup, validation), [scenario, backup, validation]);
  const dist = distanceAt(script, Math.min(t, 30));
  const x = script.lane(t);
  const failed = script.failAt !== undefined && t >= script.failAt;
  const backupOn = script.backupAt !== undefined && t >= script.backupAt;
  const mrc = script.mrcAt !== undefined && t >= script.mrcAt;
  const fog = script.fogAt !== undefined ? Math.min(1, Math.max(0, (t - script.fogAt) / 1.2)) : 0;
  const coneColor = failed ? (backupOn ? "var(--warning)" : "var(--destructive)") : "var(--primary)";
  const toPlane = (worldY: number) => EGO_Y - (worldY - dist);
  // Shrink the road scene on narrow screens so the vehicle stays in view.
  const boxRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setFit(Math.min(1, (e?.contentRect.width ?? 900) / 900)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const others = [
    { lane: 370, y0: 500, v: 240 },
    { lane: 470, y0: 180, v: 275 },
    { lane: 370, y0: -500, v: 250 },
    { lane: 470, y0: 1100, v: 265 },
  ];

  const pedX = 300 + 420 * Math.min(1, Math.max(0, (t - 1.2) / 3.6));
  const pedY = toPlane(CROSS_Y);
  const pedDetected = script.pedestrian && t >= 1.6 && t < 5.2;

  return (
    <div ref={boxRef} className="relative h-full w-full overflow-hidden rounded-xl border border-border bg-[oklch(0.13_0.025_260)]" style={{ perspective: "1200px" }}>
      <div
        className="absolute left-1/2"
        style={{ bottom: -150 * fit, width: PW, height: PH, marginLeft: -PW / 2, transform: `rotateX(50deg) scale(${1.18 * fit})`, transformOrigin: "50% 100%", transformStyle: "preserve-3d" }}
      >
        {/* ground */}
        <div className="absolute inset-0 bg-[oklch(0.16_0.02_258)]" style={{ backgroundImage: "linear-gradient(oklch(1 0 0 / 0.03) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 0.03) 1px, transparent 1px)", backgroundSize: "50px 50px", backgroundPosition: `0 ${mod(dist, 50)}px` }} />
        {/* sidewalks */}
        <div className="absolute top-0 bottom-0 bg-[oklch(0.22_0.015_258)]" style={{ left: 270, width: 50 }} />
        <div className="absolute top-0 bottom-0 bg-[oklch(0.22_0.015_258)]" style={{ left: 700, width: 50 }} />
        {/* road */}
        <div className="absolute top-0 bottom-0 bg-road" style={{ left: 320, width: 380 }} />
        {[420, 520].map((lx) => (
          <div key={lx} className="absolute top-0 bottom-0 w-[4px]" style={{ left: lx - 2, backgroundImage: "linear-gradient(oklch(0.92 0.01 250 / 0.55) 0 50%, transparent 50% 100%)", backgroundSize: "4px 80px", backgroundPosition: `0 ${mod(dist, 80)}px` }} />
        ))}
        <div className="absolute top-0 bottom-0 w-[3px] bg-warning/60" style={{ left: 617 }} />
        <div className="absolute top-0 bottom-0 w-[3px] bg-foreground/30" style={{ left: 322 }} />
        {/* crosswalk */}
        {[0, 1, 2].map((k) => {
          const y = toPlane(CROSS_Y - k * 1800);
          if (y < -120 || y > PH + 60) return null;
          return (
            <div key={k} className="absolute" style={{ left: 320, width: 380, top: y - 30, height: 60, backgroundImage: "repeating-linear-gradient(90deg, oklch(0.92 0.01 250 / 0.65) 0 22px, transparent 22px 44px)" }} />
          );
        })}
        {/* buildings */}
        {Array.from({ length: Math.ceil(PH / PERIOD) + 2 }).map((_, row) =>
          BUILDINGS.map((b, i) => {
            if (i % 3 !== row % 3) return null;
            const y = mod(row * PERIOD + dist, PH + PERIOD) - PERIOD;
            return (
              <div key={`${row}-${i}`} className="absolute rounded-[3px] border border-foreground/10" style={{
                left: b.x, width: b.w - 30, top: y, height: b.h,
                background: "linear-gradient(135deg, oklch(0.3 0.03 258), oklch(0.22 0.03 260))",
                boxShadow: `${b.side === "l" ? 18 : -18}px 22px 0 oklch(0.1 0.02 260 / 0.7)`,
                backgroundImage: "linear-gradient(135deg, oklch(0.3 0.03 258), oklch(0.22 0.03 260)), radial-gradient(circle, oklch(0.75 0.1 255 / 0.25) 2px, transparent 3px)",
              }}>
                <div className="absolute inset-3" style={{ backgroundImage: "radial-gradient(circle, oklch(0.8 0.08 250 / 0.22) 2px, transparent 2.5px)", backgroundSize: "18px 18px" }} />
              </div>
            );
          }),
        )}
        {/* other vehicles */}
        {others.map((o, i) => {
          const y = mod(EGO_Y - (o.y0 + o.v * t - dist) + 200, PH + 400) - 200;
          return <img key={i} src={top.url} alt="" className="absolute" style={{ left: o.lane - CAR_W / 2, top: y - CAR_H / 2, width: CAR_W, height: CAR_H, filter: "grayscale(1) brightness(0.55)" }} />;
        })}
        {/* pedestrian */}
        {script.pedestrian && t >= 1.0 && pedX < 720 && (
          <div className="absolute" style={{ left: pedX - 9, top: pedY - 9 }}>
            <div className="h-[18px] w-[18px] rounded-full bg-warning shadow-[0_0_20px_var(--warning)]" />
            {pedDetected && (
              <div className="absolute -left-5 -top-5 h-[58px] w-[58px] rounded border-2 border-warning">
                <span className="absolute -top-6 left-0 whitespace-nowrap text-[13px] font-bold text-warning">PEDESTRIAN</span>
              </div>
            )}
          </div>
        )}
        {/* LiDAR + cone */}
        <div className="absolute" style={{ left: x, top: EGO_Y }}>
          <div className={cn("absolute -left-[260px] -top-[260px] h-[520px] w-[520px] rounded-full border border-primary/15 transition-opacity", failed && !backupOn ? "opacity-20" : "opacity-100")}>
            <div className="absolute inset-[80px] rounded-full border border-primary/15" />
            <div className="absolute inset-[160px] rounded-full border border-primary/20" />
            <div className="absolute inset-0 animate-lidar rounded-full" style={{ background: "conic-gradient(from 0deg, transparent 0deg, color-mix(in oklab, var(--primary) 32%, transparent) 30deg, transparent 32deg)" }} />
          </div>
          <div className="absolute" style={{ left: -110, top: -CAR_H / 2 - 330, width: 220, height: 330, background: `linear-gradient(to top, color-mix(in oklab, ${coneColor} 45%, transparent), transparent)`, clipPath: "polygon(38% 100%, 62% 100%, 100% 0, 0 0)", opacity: failed && !backupOn ? 0.35 : 0.8, transition: "opacity .4s" }} />
        </div>
        {/* ego */}
        <div className="absolute" style={{ left: x - CAR_W / 2, top: EGO_Y - CAR_H / 2, width: CAR_W, height: CAR_H }}>
          {mrc && <div className="absolute -inset-4 animate-pulse-ring rounded-xl border-2 border-warning" />}
          <img src={top.url} alt="AV-01" className="h-full w-full" style={{ filter: "drop-shadow(0 0 14px color-mix(in oklab, var(--primary) 60%, transparent))" }} />
          {failed && <div className={cn("absolute left-1/2 top-1 h-3 w-3 -translate-x-1/2 rounded-full", backupOn ? "bg-warning" : "bg-destructive animate-pulse")} />}
        </div>
      </div>

      {/* fog */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-muted-foreground/90 via-muted-foreground/55 to-muted-foreground/25" style={{ opacity: fog * 0.85 }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-[oklch(0.13_0.025_260)] to-transparent" />

      {/* HUD */}
      <div className="absolute bottom-5 left-5 flex items-end gap-6">
        <div>
          <div className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground">SPEED</div>
          <div className="tabular text-3xl font-light text-foreground">{Math.round((script.speed(t) / CRUISE) * 30)}<span className="ml-1 text-sm text-muted-foreground">mph</span></div>
        </div>
        <div>
          <div className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground">PERCEPTION</div>
          <div className={cn("text-sm font-semibold", failed ? (backupOn ? "text-warning" : "text-destructive") : "text-success")}>
            {failed ? (backupOn ? "BACKUP ACTIVE" : "PRIMARY OFFLINE") : "NOMINAL"}
          </div>
        </div>
      </div>
      <div className="absolute right-3 top-3 hidden text-[10px] sm:block lg:bottom-5 lg:right-5 lg:top-auto tracking-[0.15em] text-muted-foreground/70">ILLUSTRATIVE SIMULATION · NOT ENGINEERING VALIDATION</div>
    </div>
  );
}
