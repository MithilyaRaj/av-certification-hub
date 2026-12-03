import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import side from "@/assets/av-side.webp.asset.json";
import { StageShell } from "@/components/av/Shell";
import { CheckRow, Disclosure, PrimaryButton, Seal, Segmented, StageHeader, Toggle } from "@/components/av/ui";
import { CASES, MIN_REGION_MILES, MIN_TOTAL_MILES, fmt, regionName, totalMiles, type CaseId } from "@/lib/av/model";
import { useAv } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/certify")({
  head: () => ({
    meta: [
      { title: "Deployment Certification — AV Certify" },
      { name: "description", content: "Evaluate real-world testing evidence and determine deployment eligibility." },
      { property: "og:title", content: "From Testing to Public Roads — AV Certify" },
      { property: "og:description", content: "Mileage alone never earns deployment: every safety criterion must be met." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CertifyPage,
});

const REASON: Record<CaseId, string> = {
  A: "The manufacturer has not completed the required 50,000 autonomous public-road testing miles.",
  B: "Sufficient testing mileage does not compensate for unresolved engineering safety failures.",
  C: "All modeled deployment requirements have been satisfied.",
};

function CertifyPage() {
  const av = useAv();
  const navigate = useNavigate();
  const regions = av.odd.regions;
  const total = totalMiles(av.evidence, regions);
  const pct = Math.min(100, (total / MIN_TOTAL_MILES) * 100);
  const caseMeta = CASES.find((c) => c.id === av.caseId);
  const failed = av.deploy.filter((c) => !c.ok);
  const key = `${av.caseId}-${total}`;

  return (
    <StageShell>
      <div className="mx-auto grid h-full max-w-[1500px] grid-cols-1 gap-8 px-4 py-5 lg:min-h-[600px] lg:grid-cols-[minmax(0,1.6fr)_minmax(380px,1fr)] lg:gap-12 lg:px-8 lg:py-8">
        <section className="flex min-w-0 flex-col">
          <StageHeader n="03" title="From Testing to Public Roads." sub="Deployment requires demonstrated safety — not just the quantity of testing." />
          <div className="mt-6">{av.application ? <div className="text-sm text-muted-foreground">Uploaded application · <span className="text-foreground">{av.application.manufacturer} — {av.application.vehicle}</span></div> : av.mode !== "demo" ? <div className="text-sm text-muted-foreground">Manual entry · set the miles and evidence below</div> : <Segmented size="lg" value={av.caseId} onChange={av.setCase} options={CASES.map((c) => ({ id: c.id, label: `${c.label} · ${c.title}` }))} />}</div>

          <div className="relative mt-4 min-h-[340px] flex-1 lg:min-h-0">
            <img src={side.url} alt="AV-01 side profile" className="absolute bottom-0 right-0 w-[72%] opacity-90" style={{ maskImage: "radial-gradient(ellipse 50% 46% at 50% 52%, #000 65%, transparent 100%)" }} />
            <div className="relative z-10 pt-6">
              <div className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">AUTONOMOUS PUBLIC-ROAD MILES</div>
              <div className="mt-1 flex items-baseline gap-4">
                <span key={key} className="tabular animate-rise text-6xl font-extralight sm:text-8xl tracking-tight text-foreground">{fmt(total)}</span>
                <span className="text-lg text-muted-foreground">/ {fmt(MIN_TOTAL_MILES)}</span>
              </div>
              <Bar pct={pct} ok={total >= MIN_TOTAL_MILES} k={key} wide />
              <div className="mt-6 grid max-w-md gap-4">
                {regions.map((r) => {
                  const m = av.evidence.regionMiles[r] ?? 0;
                  return (
                    <div key={r}>
                      <div className="flex justify-between text-sm"><span className="text-foreground">{regionName(r)}</span><span className="tabular text-muted-foreground">{fmt(m)} mi · min {fmt(MIN_REGION_MILES)}</span></div>
                      <Bar pct={Math.min(100, (m / (MIN_TOTAL_MILES * 0.7)) * 100)} ok={m >= MIN_REGION_MILES} k={`${key}-${r}`} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <aside className="flex min-w-0 flex-col pr-1 lg:overflow-y-auto">
          <div className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">{av.application ? "UPLOADED APPLICATION" : av.mode !== "demo" ? "MANUAL APPLICATION" : `${caseMeta?.label.toUpperCase()} — ${caseMeta?.title.toUpperCase()}`}</div>
          <ul className="mt-3">
            {av.deploy.slice(2, 6).map((c) => <CheckRow key={c.label} ok={c.ok}>{c.label}</CheckRow>)}
          </ul>

          <Disclosure label="All Deployment Criteria" className="mt-4">
            <ul>{av.deploy.map((c) => <CheckRow key={c.label} ok={c.ok}>{c.label}</CheckRow>)}</ul>
          </Disclosure>
          <Disclosure label="Edit Evidence">
            {regions.map((r) => {
              const m = av.evidence.regionMiles[r] ?? 0;
              return (
                <div key={r} className="flex items-center justify-between py-1.5 text-sm text-foreground/90">
                  <span>{regionName(r)} miles</span>
                  <span className="flex items-center gap-1">
                    <button type="button" aria-label={`Decrease ${regionName(r)} miles`} onClick={() => av.setEvidence({ regionMiles: { ...av.evidence.regionMiles, [r]: Math.max(0, m - 2_500) } })} className="h-6 w-6 rounded border border-border">−</button>
                    <span className="tabular w-20 text-center">{fmt(m)}</span>
                    <button type="button" aria-label={`Increase ${regionName(r)} miles`} onClick={() => av.setEvidence({ regionMiles: { ...av.evidence.regionMiles, [r]: m + 2_500 } })} className="h-6 w-6 rounded border border-border">+</button>
                  </span>
                </div>
              );
            })}
            <p className="pb-1 text-[11px] text-muted-foreground/70">Total mileage is the sum of the regional mileage.</p>
            <Toggle label="Hardware testing passed" checked={av.evidence.hardware} onChange={(hardware) => av.setEvidence({ hardware })} />
            <Toggle label="Software testing passed" checked={av.evidence.software} onChange={(software) => av.setEvidence({ software })} />
            <Toggle label="Redundancy requirements satisfied" checked={av.evidence.redundancy} onChange={(redundancy) => av.setEvidence({ redundancy })} />
            <Toggle label="MRC requirements satisfied" checked={av.evidence.mrc} onChange={(mrc) => av.setEvidence({ mrc })} />
            <Toggle label="All incidents reported" checked={av.evidence.incidentsReported} onChange={(incidentsReported) => av.setEvidence({ incidentsReported })} />
            <Toggle label="All defects resolved" checked={av.evidence.defectsResolved} onChange={(defectsResolved) => av.setEvidence({ defectsResolved })} />
          </Disclosure>

          <div className="mt-auto border-t border-border pt-6">
            {(
              <div key={av.deploymentApproved ? "ok" : "no"} className="flex animate-rise gap-5">
                <Seal ok={av.deploymentApproved} size={104} />
                <div className="min-w-0">
                  <div className={cn("text-2xl font-bold tracking-[0.04em]", av.deploymentApproved ? "text-success" : "text-destructive")}>
                    {av.deploymentApproved ? "DEPLOYMENT APPROVED" : "DEPLOYMENT DENIED"}
                  </div>
                  {av.deploymentApproved ? (
                    <p className="mt-1 text-sm text-muted-foreground">The vehicle satisfies the modeled requirements of the proposed federal certification framework.</p>
                  ) : (
                    <ul className="mt-1">{failed.map((c) => <CheckRow key={c.label} ok={false}>{c.label}</CheckRow>)}</ul>
                  )}
                  {av.mode === "demo" && isPristine(av) && <p className="mt-2 text-xs text-muted-foreground/80">{REASON[av.caseId]}</p>}
                </div>
              </div>
            )}
            {(
              <PrimaryButton className="mt-5 w-full" onClick={() => navigate({ to: "/monitor" })}>Continue to Continued Compliance <ArrowRight className="h-4 w-4" /></PrimaryButton>
            )}
          </div>
        </aside>
      </div>
    </StageShell>
  );
}

// Show the case's narrative reason only when the result is driven by the case record itself.
function isPristine(av: ReturnType<typeof useAv>) {
  const failedOther = av.deploy.slice(6).some((c) => !c.ok);
  return !failedOther && (av.caseId === "C" ? av.deploymentApproved : !av.deploymentApproved);
}

function Bar({ pct, ok, k, wide }: { pct: number; ok: boolean; k: string; wide?: boolean }) {
  return (
    <div className={cn("mt-2 overflow-hidden rounded-full bg-muted", wide ? "h-2 max-w-xl" : "h-1.5")}>
      <div key={k} className={cn("h-full rounded-full transition-[width] duration-1000 ease-out", ok ? "bg-primary" : "bg-warning")} style={{ width: `${pct}%`, animation: "grow 1.1s cubic-bezier(.2,.7,.2,1) both" }} />
    </div>
  );
}
