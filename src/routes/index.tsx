import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Play, ArrowRight } from "lucide-react";
import hero from "@/assets/av-hero.webp.asset.json";
import { Logo } from "@/components/av/Shell";
import { useAv } from "@/lib/av/store";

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
  { v: "500,000", l: "Autonomous public-road testing miles" },
  { v: "Annual", l: "Mandatory safety inspections" },
];

function Landing() {
  const av = useAv();
  const navigate = useNavigate();
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="absolute inset-0">
        <img src={hero.url} alt="White Level 4 autonomous vehicle with roof-mounted LiDAR in a dark studio" fetchPriority="high" className="h-full w-full animate-slow-zoom object-cover object-[70%_50%]" />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background via-background/60 to-transparent" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[1500px] items-center justify-between px-10 py-7">
        <Logo />
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground">DEFINE · TEST · CERTIFY · MONITOR</span>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-center px-10">
        <div className="max-w-2xl animate-rise">
          <div className="text-xs font-semibold tracking-[0.3em] text-primary">PROPOSED FEDERAL FRAMEWORK · SAE LEVEL 4</div>
          <h1 className="mt-5 text-6xl font-semibold leading-[1.02] tracking-tight text-foreground xl:text-7xl">
            The Road to Autonomous Vehicle Certification.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            A unified federal safety framework for the responsible deployment of Level 4 autonomous vehicles.
          </p>
          <div className="mt-10 flex items-center gap-4">
            <button type="button" onClick={() => { av.start("demo"); navigate({ to: "/define" }); }} className="inline-flex h-14 items-center gap-3 rounded-md bg-primary px-8 text-base font-semibold text-primary-foreground shadow-[0_10px_40px_-10px_var(--primary)] transition hover:bg-primary-glow">
              <Play className="h-4 w-4 fill-current" /> Launch Demo
            </button>
            <button type="button" onClick={() => { av.start("manual"); navigate({ to: "/define" }); }} className="inline-flex h-14 items-center gap-3 rounded-md border border-foreground/25 px-8 text-base font-medium text-foreground transition hover:border-foreground/60">
              Begin Certification <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-[1500px] px-10 pb-6">
        <div className="grid grid-cols-3 border-t border-border">
          {STATS.map((s, i) => (
            <div key={s.l} className="animate-rise py-7 pr-8" style={{ animationDelay: `${300 + i * 120}ms` }}>
              <div className="tabular text-5xl font-light tracking-tight text-foreground">{s.v}</div>
              <div className="mt-2 text-sm text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
        <footer className="flex items-center justify-between border-t border-border pt-5 text-[11px] text-muted-foreground/80">
          <span>Carnegie Mellon University | Engineering and Public Policy | Proposed Policy Demonstration</span>
          <span>Demonstrates a proposed regulatory framework — not an existing federal certification program.</span>
        </footer>
      </section>
    </div>
  );
}
