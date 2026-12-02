import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RotateCcw, ArrowLeft } from "lucide-react";
import hero from "@/assets/av-hero.webp.asset.json";
import { StageShell } from "@/components/av/Shell";
import { CheckRow, Disclaimer, Disclosure, GhostButton, PrimaryButton, Seal } from "@/components/av/ui";
import { CASES, ROADS, STATUS_LABEL, WEATHER, fmt, regionName, totalMiles } from "@/lib/av/model";
import { useAv } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/summary")({
  head: () => ({
    meta: [
      { title: "Certification Summary — AV Certify" },
      { name: "description", content: "Final certification outcome for the AV-01 Level 4 autonomous vehicle." },
      { property: "og:title", content: "Innovation Without Compromising Public Safety — AV Certify" },
      { property: "og:description", content: "A consistent federal certification framework for Level 4 autonomous vehicles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SummaryPage,
});

type Tone = "ok" | "warn" | "fail";
const toneText: Record<Tone, string> = { ok: "text-success", warn: "text-warning", fail: "text-destructive" };

function SummaryPage() {
  const av = useAv();
  const navigate = useNavigate();
  const oddOk = av.approvedOdd !== null && !av.oddPendingRevalidation;
  const engOk = av.permitApproved && av.permitEvaluated;
  const depOk = av.deploymentApproved && av.deployEvaluated;
  const opOk = depOk && av.status === "authorized";
  const all = oddOk && engOk && depOk && opOk;

  const outcomes: { k: string; v: string; tone: Tone }[] = [
    { k: "Operational Design Domain", v: oddOk ? "Defined & Approved" : av.oddPendingRevalidation ? "Expansion Pending Validation" : "Not Confirmed", tone: oddOk ? "ok" : "warn" },
    { k: "Engineering Safety & Testing Permit", v: !av.permitEvaluated ? "Not Evaluated" : av.permitApproved ? "Permit Approved" : "Permit Denied", tone: engOk ? "ok" : av.permitEvaluated ? "fail" : "warn" },
    { k: "Deployment Certification", v: !av.deployEvaluated ? "Not Evaluated" : av.deploymentApproved ? "Deployment Approved" : "Deployment Denied", tone: depOk ? "ok" : av.deployEvaluated ? "fail" : "warn" },
    { k: "Current Operating Authorization", v: depOk ? STATUS_LABEL[av.status] : "Not Authorized", tone: opOk ? "ok" : av.status === "inspection" || av.status === "mrc" ? "warn" : "fail" },
  ];

  const concerns = [
    ...(!oddOk ? ["ODD not confirmed or expansion awaiting validation"] : []),
    ...av.permit.filter((c) => !c.ok).map((c) => `Testing permit: ${c.label}`),
    ...av.deploy.filter((c) => !c.ok).map((c) => `Deployment: ${c.label}`),
    ...(depOk && av.status !== "authorized" ? [`Operations: ${STATUS_LABEL[av.status]}`] : []),
  ];
  const total = totalMiles(av.evidence, av.odd.regions);

  return (
    <StageShell>
      <div className="relative min-h-full">
        <div className="absolute inset-0 overflow-hidden">
          <img src={hero.url} alt="" className="h-full w-full object-cover object-[75%_50%] opacity-70" />
          <div className="absolute inset-0 bg-linear-to-r from-background via-background/85 to-background/10" />
        </div>
        <div className="relative mx-auto grid min-h-full max-w-[1500px] grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 px-8 py-10">
          <section className="flex flex-col">
            <div className="text-xs font-semibold tracking-[0.3em] text-primary">CERTIFICATION SUMMARY</div>
            <div className="mt-6 rounded-xl border border-border bg-background/75 p-8 backdrop-blur">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <div className="text-[11px] tracking-[0.2em] text-muted-foreground">VEHICLE</div>
                  <div className="mt-1 text-3xl font-semibold tracking-tight text-foreground">AV-01</div>
                  <div className="text-sm text-muted-foreground">Meridian Autonomy (fictional) · SAE Level 4</div>
                </div>
                <Seal ok={all} size={96} />
              </div>
              <dl className="mt-6 divide-y divide-border border-t border-border">
                {outcomes.map((o, i) => (
                  <div key={o.k} className="flex animate-rise items-center justify-between py-4" style={{ animationDelay: `${i * 120}ms` }}>
                    <dt className="text-sm text-muted-foreground">{o.k}</dt>
                    <dd className={cn("text-base font-semibold", toneText[o.tone])}>{o.v}</dd>
                  </div>
                ))}
              </dl>
              <Disclosure label="Full Certification Report">
                <div className="space-y-2 text-sm">
                  <R k="Defined ODD" v={`${av.odd.regions.map(regionName).join(", ")} · ${av.odd.roads.map((r) => ROADS.find((x) => x.id === r)?.name).join(", ")} · ${av.odd.weather.map((w) => WEATHER.find((x) => x.id === w)?.name).join(", ")} · ${av.odd.days}, ${av.odd.hours}`} />
                  <R k="Engineering safety testing" v={`${av.safety.scenarios} simulated scenarios · HW ${av.safety.hardware ? "pass" : "fail"} · SW ${av.safety.software ? "pass" : "fail"} · Redundancy ${av.safety.redundancy ? "pass" : "fail"} · MRC ${av.safety.mrc ? "pass" : "fail"}`} />
                  <R k="Federal testing permit" v={outcomes[1]?.v ?? ""} />
                  <R k="Total autonomous miles" v={`${fmt(total)} mi (${CASES.find((c) => c.id === av.caseId)?.label})`} />
                  <R k="Regional testing" v={av.odd.regions.map((r) => `${regionName(r)} ${fmt(av.evidence.regionMiles[r] ?? 0)}`).join(" · ")} />
                  <R k="Deployment permit" v={outcomes[2]?.v ?? ""} />
                  <R k="Continued compliance" v={outcomes[3]?.v ?? ""} />
                  <div className="pt-2">
                    <div className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Outstanding concerns</div>
                    {concerns.length === 0 ? <p className="mt-1 text-foreground">None</p> : <ul className="mt-1">{concerns.map((c) => <CheckRow key={c} ok={false}>{c}</CheckRow>)}</ul>}
                  </div>
                </div>
              </Disclosure>
            </div>
            {depOk && !opOk && <p className="mt-3 text-xs text-warning">A deployment permit was granted, but the vehicle is currently not authorized to operate.</p>}
          </section>

          <section className="flex flex-col justify-end pb-6">
            <h2 className="text-5xl font-semibold leading-[1.05] tracking-tight text-foreground xl:text-6xl">Innovation Without Compromising Public Safety.</h2>
            <p className="mt-5 max-w-lg text-base text-muted-foreground">A consistent federal certification framework allows autonomous vehicle technology to advance while establishing enforceable safety requirements across the United States.</p>
            <div className="mt-8 flex items-center gap-4">
              <PrimaryButton onClick={() => { av.start("demo"); navigate({ to: "/define" }); }}><RotateCcw className="h-4 w-4" /> Restart Demonstration</PrimaryButton>
              <GhostButton className="h-12 px-5 text-sm" onClick={() => navigate({ to: "/define" })}><ArrowLeft className="h-4 w-4" /> Return to Certification</GhostButton>
            </div>
            <div className="mt-10 max-w-xl"><Disclaimer /></div>
          </section>
        </div>
      </div>
    </StageShell>
  );
}

const R = ({ k, v }: { k: string; v: string }) => (
  <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-3"><span className="text-muted-foreground">{k}</span><span className="text-foreground">{v}</span></div>
);
