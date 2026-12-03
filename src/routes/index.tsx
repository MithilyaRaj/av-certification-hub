import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Play, ArrowRight, Upload, Download } from "lucide-react";
import hero from "@/assets/av-hero.webp.asset.json";
import { Logo } from "@/components/av/Shell";
import { useAv } from "@/lib/av/store";
import { parseApplication } from "@/lib/av/application";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AV Certify — The Road to Autonomous Vehicle Certification" },
      { name: "description", content: "A unified federal safety framework for the responsible deployment of Level 4 autonomous vehicles." },
      { property: "og:title", content: "AV Certify — The Road to Autonomous Vehicle Certification" },
      { property: "og:description", content: "Define. Test. Certify. Monitor. An interactive proposed-policy demonstration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const STATS = [
  { v: "100+", l: "Simulated driving scenarios" },
  { v: "50,000", l: "Autonomous public-road testing miles" },
  { v: "Annual", l: "Mandatory safety inspections" },
];

function Landing() {
  const av = useAv();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const r = parseApplication(await file.text());
    if (fileRef.current) fileRef.current.value = "";
    if (!r.ok) return setError(r.error);
    setError(null);
    av.loadApplication(r.app);
    navigate({ to: "/define" });
  };
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="absolute inset-0">
        <img src={hero.url} alt="White Level 4 autonomous vehicle with roof-mounted LiDAR in a dark studio" fetchPriority="high" className="h-full w-full animate-slow-zoom object-cover object-[70%_50%]" />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background via-background/60 to-transparent" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[1500px] items-center justify-between px-6 py-6 lg:px-10 lg:py-7">
        <Logo />
        <span className="hidden text-[11px] tracking-[0.2em] text-muted-foreground sm:inline">DEFINE · TEST · CERTIFY · MONITOR</span>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-center px-6 py-10 lg:px-10 lg:py-0">
        <div className="max-w-2xl animate-rise">
          <div className="text-xs font-semibold tracking-[0.3em] text-primary">PROPOSED FEDERAL FRAMEWORK · SAE LEVEL 4</div>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl xl:text-7xl">
            The Road to Autonomous Vehicle Certification.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            A unified federal safety framework for the responsible deployment of Level 4 autonomous vehicles.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <button type="button" onClick={() => { av.start("demo"); navigate({ to: "/define" }); }} className="inline-flex h-14 items-center justify-center gap-3 rounded-md bg-primary px-8 text-base font-semibold text-primary-foreground shadow-[0_10px_40px_-10px_var(--primary)] transition hover:bg-primary-glow">
              <Play className="h-4 w-4 fill-current" /> Launch Demo
            </button>
            <button type="button" onClick={() => { av.start("manual"); navigate({ to: "/define" }); }} className="inline-flex h-14 items-center justify-center gap-3 rounded-md border border-foreground/25 px-8 text-base font-medium text-foreground transition hover:border-foreground/60">
              Begin Certification <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" aria-label="Vehicle application file" onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 font-medium text-primary hover:text-primary-glow">
              <Upload className="h-4 w-4" /> Upload Vehicle Application
            </button>
            <a href="/samples/av-01-application.json" download className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
              <Download className="h-3.5 w-3.5" /> Sample: approved
            </a>
            <a href="/samples/av-02-unresolved-failures.json" download className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
              <Download className="h-3.5 w-3.5" /> Sample: unresolved failures
            </a>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-[1500px] px-6 pb-6 lg:px-10">
        <div className="grid grid-cols-1 border-t border-border sm:grid-cols-3">
          {STATS.map((s, i) => (
            <div key={s.l} className="animate-rise py-5 pr-8 sm:py-7" style={{ animationDelay: `${300 + i * 120}ms` }}>
              <div className="tabular text-5xl font-light tracking-tight text-foreground">{s.v}</div>
              <div className="mt-2 text-sm text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
        <footer className="flex flex-col gap-2 border-t sm:flex-row sm:items-center sm:justify-between border-border pt-5 text-[11px] text-muted-foreground/80">
          <span>Carnegie Mellon University | Engineering and Public Policy | Proposed Policy Demonstration</span>
          <span>Demonstrates a proposed regulatory framework — not an existing federal certification program.</span>
        </footer>
      </section>
    </div>
  );
}
