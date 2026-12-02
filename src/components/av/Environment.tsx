import side from "@/assets/av-side.webp.asset.json";
import { cn } from "@/lib/utils";

export type Preview = "clear" | "rain" | "snow" | "fog" | "night";

// Deterministic skyline per region.
const SKYLINES: Record<string, number[]> = {
  pgh: [40, 62, 48, 90, 70, 120, 84, 56, 140, 96, 66, 110, 52, 78, 44, 92, 60],
  sf: [36, 54, 70, 46, 160, 88, 64, 104, 58, 74, 130, 50, 68, 42, 86, 56, 40],
  phx: [24, 34, 28, 46, 38, 60, 32, 72, 40, 30, 52, 36, 26, 44, 30, 38, 24],
};

export function Environment({ region, preview, className }: { region: string; preview: Preview; className?: string }) {
  const heights = SKYLINES[region] ?? SKYLINES["pgh"] ?? [];
  const night = preview === "night";
  const w = 1000 / heights.length;
  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-border", className)}>
      <div
        className="absolute inset-0 transition-[background] duration-1000"
        style={{
          background: night
            ? "linear-gradient(180deg, oklch(0.12 0.03 265) 0%, oklch(0.16 0.04 262) 60%, oklch(0.13 0.02 260) 100%)"
            : preview === "clear"
              ? "linear-gradient(180deg, oklch(0.32 0.07 252) 0%, oklch(0.42 0.06 240) 55%, oklch(0.2 0.03 255) 100%)"
              : "linear-gradient(180deg, oklch(0.3 0.02 250) 0%, oklch(0.36 0.02 245) 55%, oklch(0.19 0.02 255) 100%)",
        }}
      />
      {night && <div className="absolute left-[78%] top-[12%] h-10 w-10 rounded-full bg-foreground/80 shadow-[0_0_60px_10px_oklch(1_0_0/0.15)]" />}
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[30%] h-[38%] w-full">
        {heights.map((h, i) => (
          <g key={i}>
            <rect x={i * w} y={200 - h} width={w - 4} height={h} fill={night ? "oklch(0.18 0.03 262)" : "oklch(0.24 0.03 258)"} />
            {night && Array.from({ length: Math.floor(h / 22) }).map((_, j) => (
              <rect key={j} x={i * w + 8 + ((i + j) % 3) * 10} y={200 - h + 10 + j * 20} width={4} height={4} fill="oklch(0.85 0.12 85 / 0.6)" />
            ))}
          </g>
        ))}
      </svg>
      {/* road */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-road">
        <div className="absolute inset-x-0 top-0 h-px bg-foreground/15" />
        <div className="absolute inset-x-0 top-[45%] h-[3px]" style={{ backgroundImage: "repeating-linear-gradient(90deg, oklch(0.9 0.02 90 / 0.5) 0 60px, transparent 60px 120px)" }} />
        {(preview === "rain" || night) && <div className="absolute inset-0 bg-linear-to-b from-primary/10 to-transparent" />}
      </div>
      <img src={side.url} alt="AV-01 autonomous vehicle, side profile" className="absolute bottom-[4%] left-1/2 w-[78%] -translate-x-1/2" style={{ maskImage: "radial-gradient(ellipse 52% 48% at 50% 52%, #000 70%, transparent 100%)", filter: night ? "brightness(0.75)" : preview === "fog" ? "brightness(0.85) contrast(0.8)" : "none" }} />
      {night && <div className="absolute bottom-[14%] left-[85%] h-16 w-72 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_left,oklch(0.95_0.05_90/0.35),transparent_70%)]" />}
      <div className={cn("pointer-events-none absolute inset-0 transition-opacity duration-700 fx-rain", preview === "rain" ? "opacity-100" : "opacity-0")} />
      <div className={cn("pointer-events-none absolute inset-0 transition-opacity duration-700 fx-snow", preview === "snow" ? "opacity-100" : "opacity-0")} />
      <div className={cn("pointer-events-none absolute inset-0 bg-linear-to-t from-muted-foreground/60 via-muted-foreground/45 to-muted-foreground/30 backdrop-blur-[2px] transition-opacity duration-1000", preview === "fog" ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
