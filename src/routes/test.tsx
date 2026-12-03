import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { StageShell } from "@/components/av/Shell";
import { Simulation, useSimClock } from "@/components/av/Simulation";
import { Bullets, CheckRow, Disclosure, GhostButton, PrimaryButton, Segmented, StageHeader, Toggle } from "@/components/av/ui";
import { getScript } from "@/lib/av/scenarios";
import { MIN_SCENARIOS } from "@/lib/av/model";
import { useAv, type ScenarioId } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/test")({
  head: () => ({
    meta: [
      { title: "Safety Testing — AV Certify" },
      { name: "description", content: "Demonstrate engineering safety, redundancy and Minimal Risk Condition behaviour, then evaluate a federal testing permit." },
      { property: "og:title", content: "Prove Your Vehicle Is Safe — AV Certify" },
      { property: "og:description", content: "Interactive safety scenarios and public-road testing permit evaluation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TestPage,
});

const SCENARIOS: { id: ScenarioId; label: string }[] = [
  { id: "normal", label: "Normal Operation" },
  { id: "sensor", label: "Sensor Failure" },
  { id: "odd", label: "ODD Violation" },
  { id: "pedestrian", label: "Pedestrian Crossing" },
];

function TestPage() {
  const av = useAv();
  const navigate = useNavigate();
  const t = useSimClock(av.runKey);
  const { hardware, software, redundancy, mrc } = av.safety;
  const validation = useMemo(() => ({ hardware, software, redundancy, mrc }), [hardware, software, redundancy, mrc]);
  const script = useMemo(() => getScript(av.scenario, av.backup, validation), [av.scenario, av.backup, validation]);
  const done = t >= script.outcomeAt;

  return (
    <StageShell>
      <div className="mx-auto flex h-full max-w-[1500px] flex-col px-4 py-5 lg:min-h-[600px] lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <StageHeader n="02" title="Prove Your Vehicle Is Safe." />
          <Segmented size="lg" value={av.scenario} onChange={av.setScenario} options={SCENARIOS} />
        </div>

        <div className="mt-6 grid min-h-0 flex-1 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2.3fr)_minmax(340px,1fr)]">
          <div className="relative h-[440px] min-h-0 lg:h-auto">
            <Simulation scenario={av.scenario} backup={av.backup} validation={validation} t={t} />
            <div className="absolute left-3 top-3 w-[min(300px,calc(100%-1.5rem))] space-y-2 sm:left-5 sm:top-5">
              {script.steps.filter((s) => t >= s.t).map((s) => (
                <div key={s.text} className="flex animate-rise items-center gap-3 rounded-md border border-border bg-background/70 px-3 py-2 text-sm text-foreground backdrop-blur">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", { info: "bg-primary", warn: "bg-warning", fail: "bg-destructive", ok: "bg-success" }[s.tone])} />
                  {s.text}
                </div>
              ))}
            </div>
          </div>

          <aside className="flex min-h-0 flex-col pr-1 lg:overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">SCENARIO OUTCOME</span>
              <GhostButton onClick={av.replay}><RotateCcw className="h-3.5 w-3.5" /> Replay Scenario</GhostButton>
            </div>
            <div className="mt-3 flex h-20 items-center">
              {done ? (
                <div className={cn("animate-seal text-6xl font-bold tracking-tight", script.pass ? "text-success" : "text-destructive")}>{script.pass ? "PASS" : "FAIL"}</div>
              ) : (
                <div className="text-sm text-muted-foreground">Running scenario…</div>
              )}
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{script.why}</p>

            {av.scenario === "sensor" && (
              <div className="mt-4 rounded-md border border-border px-4 py-2">
                <Toggle label={av.backup ? "Backup Systems Enabled" : "Backup Systems Disabled"} checked={av.backup} onChange={av.setBackup} />
              </div>
            )}

            <div className="mt-5">
              <Disclosure label="View Safety Requirements">
                <div className="space-y-4">
                  <Req title="Hardware Validation" items={["Sensor reliability throughout the ODD", "Braking and steering performance", "Power system reliability", "Environmental durability", "Vibration, temperature cycling, moisture, and electromagnetic interference testing", "Hardware fault injection", "Ability to achieve MRC following hardware faults"]} />
                  <Req title="Software Validation" items={["Minimum of 100 successfully completed simulated driving scenarios", "Variations of safety-critical scenarios", "Pedestrian, cyclist, and vehicle interactions", "Software fault injection", "Ability to achieve MRC following software faults"]} />
                  <Req title="System Redundancy" items={["Redundant perception capabilities", "Backup power supplies", "Redundant braking and steering", "Automatic failure detection", "Timely transition to backup systems", "Continued backup operation until MRC is achieved"]} />
                  <Req title="Minimal Risk Condition" items={["Automatic fallback during system failures", "Automatic fallback outside the approved ODD", "No return to normal operation until faults are cleared", "Appropriate post-collision behavior"]} />
                  <p className="text-[11px] text-muted-foreground/70">These four scenarios are illustrative. They do not substitute for the required minimum of 100 simulated driving scenarios.</p>
                </div>
              </Disclosure>
              <Disclosure label="Application Evidence">
                <div className="flex items-center justify-between py-1.5 text-sm text-foreground/90">
                  <span>Simulated scenarios completed</span>
                  <span className="flex items-center gap-1">
                    <button type="button" aria-label="Fewer scenarios" onClick={() => av.setSafety({ scenarios: Math.max(0, av.safety.scenarios - 20) })} className="h-6 w-6 rounded border border-border">−</button>
                    <span className="tabular w-12 text-center">{av.safety.scenarios}</span>
                    <button type="button" aria-label="More scenarios" onClick={() => av.setSafety({ scenarios: av.safety.scenarios + 20 })} className="h-6 w-6 rounded border border-border">+</button>
                  </span>
                </div>
                <Toggle label="Hardware validation passed" checked={av.safety.hardware} onChange={(hardware) => av.setSafety({ hardware })} />
                <Toggle label="Software validation passed" checked={av.safety.software} onChange={(software) => av.setSafety({ software })} />
                <Toggle label="Redundancy validation passed" checked={av.safety.redundancy} onChange={(redundancy) => av.setSafety({ redundancy })} />
                <Toggle label="MRC validation passed" checked={av.safety.mrc} onChange={(mrc) => av.setSafety({ mrc })} />
                <Toggle label="Controlled-environment testing" checked={av.safety.controlled} onChange={(controlled) => av.setSafety({ controlled })} />
                <Toggle label="Closed-course testing" checked={av.safety.closedCourse} onChange={(closedCourse) => av.setSafety({ closedCourse })} />
                <Toggle label="Public-road testing plan submitted" checked={av.safety.planSubmitted} onChange={(planSubmitted) => av.setSafety({ planSubmitted })} />
                <Toggle label="Safety plan approved" checked={av.safety.safetyPlan} onChange={(safetyPlan) => av.setSafety({ safetyPlan })} />
              </Disclosure>
            </div>

            <div className="mt-auto border-t border-border pt-5">
              <div className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">FEDERAL TESTING PERMIT</div>
              {(
                <div key={av.permitApproved ? "ok" : "no"} className="animate-rise">
                  <div className={cn("mt-2 text-2xl font-semibold tracking-tight", av.permitApproved ? "text-success" : "text-destructive")}>
                    {av.permitApproved ? "Testing Permit Approved" : "Testing Permit Denied"}
                  </div>
                  <ul className="mt-2">
                    {av.permitApproved
                      ? <CheckRow ok>All {av.permit.length} modeled permit requirements satisfied</CheckRow>
                      : av.permit.filter((c) => !c.ok).map((c) => <CheckRow key={c.label} ok={false}>{c.label}</CheckRow>)}
                  </ul>
                  {av.permitApproved ? (
                    <>
                      <p className="mt-2 text-xs text-muted-foreground">Public-road testing authorized. Commercial deployment is not yet authorized.</p>
                      <PrimaryButton className="mt-4 w-full" onClick={() => navigate({ to: "/certify" })}>Continue to Deployment Certification <ArrowRight className="h-4 w-4" /></PrimaryButton>
                    </>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">Correct the missing items under Application Evidence{!av.backup ? " or re-enable backup systems" : ""}. The decision updates as you change them.</p>
                  )}
                </div>
              )}
              <p className="mt-3 text-[11px] text-muted-foreground/60">Requires {MIN_SCENARIOS}+ simulated scenarios and full engineering validation.</p>
            </div>
          </aside>
        </div>
      </div>
    </StageShell>
  );
}

function Req({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="mb-1.5 text-sm font-semibold text-foreground">{title}</div>
      <Bullets items={items} />
    </div>
  );
}
