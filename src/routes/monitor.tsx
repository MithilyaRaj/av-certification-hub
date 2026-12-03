import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, RotateCcw } from "lucide-react";
import side from "@/assets/av-side.webp.asset.json";
import { StageShell } from "@/components/av/Shell";
import { Bullets, Disclosure, GhostButton, PrimaryButton, Segmented, StageHeader, Toggle } from "@/components/av/ui";
import { STATUS_LABEL, type MonitorEvent, type OperatingStatus } from "@/lib/av/model";
import { useAv } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/monitor")({
  head: () => ({
    meta: [
      { title: "Continued Compliance — AV Certify" },
      { name: "description", content: "Certification is not permanent: inspections, maintenance and ODD compliance keep a vehicle authorized." },
      { property: "og:title", content: "Certification Is Not Permanent — AV Certify" },
      { property: "og:description", content: "Annual inspections and continued compliance after deployment approval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MonitorPage,
});

type Tone = "ok" | "warn" | "fail";
const EVENTS: { id: MonitorEvent; label: string }[] = [
  { id: "pass", label: "Annual Inspection Passed" },
  { id: "fail", label: "Annual Inspection Failed" },
  { id: "collision", label: "Vehicle Collision" },
  { id: "odd", label: "ODD Violation" },
];

const RESPONSE: Record<MonitorEvent, { text: string; kind: string }> = {
  none: { text: "Vehicle is in its compliant baseline state. Select a compliance event.", kind: "" },
  pass: { text: "The vehicle satisfies inspection requirements and, assuming all other applicable requirements remain satisfied, retains its authorization to operate.", kind: "" },
  fail: { text: "The vehicle is prohibited from operation until corrective actions are completed.", kind: "Operational restriction — regulators may separately pursue enforcement." },
  collision: { text: "The vehicle must remain stationary unless a safer path is determined. A post-collision inspection is required.", kind: "Operational restriction — not itself an enforcement action." },
  odd: { text: "The vehicle must automatically initiate an appropriate fallback procedure and achieve a Minimal Risk Condition.", kind: "Temporary operational response." },
};

const STATUS_TONE: Record<OperatingStatus, Tone> = { authorized: "ok", prohibited: "fail", inspection: "warn", mrc: "warn", none: "fail" };
const toneText: Record<Tone, string> = { ok: "text-success", warn: "text-warning", fail: "text-destructive" };
const toneBg: Record<Tone, string> = { ok: "bg-success", warn: "bg-warning", fail: "bg-destructive" };

function MonitorPage() {
  const av = useAv();
  const navigate = useNavigate();
  const e = av.event;
  const c = av.compliance;
  const parts: { label: string; x: number; y: number; lx: number; ly: number; tone: Tone }[] = [
    { label: "LiDAR & Sensors", x: 49, y: 17, lx: 38, ly: 4, tone: e === "fail" || !c.calibration ? "fail" : e === "odd" ? "warn" : "ok" },
    { label: "Front Cameras", x: 71, y: 45, lx: 78, ly: 18, tone: e === "collision" ? "warn" : "ok" },
    { label: "Steering", x: 79, y: 66, lx: 88, ly: 88, tone: e === "collision" ? "warn" : "ok" },
    { label: "Power System", x: 50, y: 68, lx: 50, ly: 92, tone: "ok" },
    { label: "Braking", x: 22, y: 66, lx: 10, ly: 88, tone: e === "fail" ? "fail" : "ok" },
  ];
  const statusTone = STATUS_TONE[av.status];
  const inspection = e === "fail" ? "Failed" : e === "collision" ? "Post-collision required" : "Passed";
  const maintenance = c.maintenance && c.calibration && c.software && c.pretrip ? "Current" : "Action required";

  return (
    <StageShell>
      <div className="mx-auto grid h-full max-w-[1500px] grid-cols-1 gap-8 px-4 py-5 lg:min-h-[600px] lg:grid-cols-[minmax(0,2.2fr)_minmax(340px,1fr)] lg:gap-10 lg:px-8 lg:py-7">
        <div className="flex min-h-0 min-w-0 flex-col">
        <StageHeader n="04" title="Certification Is Not Permanent." sub="A deployment permit does not guarantee permanent authorization. The vehicle must remain compliant." />
        <div className="mt-5 flex flex-wrap items-center gap-3">
            <Segmented size="lg" value={e} onChange={av.setEvent} options={EVENTS} />
            <GhostButton onClick={av.resetMonitor} className="h-11"><RotateCcw className="h-3.5 w-3.5" /> Reset Event</GhostButton>
        </div>

          <div className="relative mt-4 min-h-0 flex-1">
            <div className="relative mx-auto aspect-[16/9] max-h-full w-full">
              <img src={side.url} alt="AV-01 with inspection areas highlighted" className={cn("absolute inset-0 h-full w-full object-contain transition", (av.status === "prohibited" || av.status === "none") && "grayscale-[0.6] brightness-75")} />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {parts.map((p) => (
                  <line key={p.label} x1={p.x} y1={p.y} x2={p.lx} y2={p.ly} stroke="currentColor" strokeWidth="0.15" className={toneText[p.tone]} vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
              {parts.map((p) => (
                <div key={p.label}>
                  <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                    <span className={cn("absolute -inset-2 rounded-full opacity-60 animate-pulse-ring", toneBg[p.tone])} />
                    <span className={cn("relative block h-3 w-3 rounded-full ring-4 ring-background", toneBg[p.tone])} />
                  </span>
                  <span className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur" style={{ left: `${p.lx}%`, top: `${p.ly}%` }}>
                    <span className={cn("mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle", toneBg[p.tone])} />{p.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

          <aside className="flex min-h-0 flex-col pr-1 lg:overflow-y-auto lg:pt-8">
            <div className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">CURRENT OPERATING AUTHORIZATION</div>
            <div key={av.status} className={cn("mt-2 animate-rise text-3xl font-semibold tracking-tight", toneText[statusTone])}>{STATUS_LABEL[av.status]}</div>
            {av.status === "none" && <p className="mt-1 text-xs text-muted-foreground">No deployment permit has been approved in Stage 03.</p>}
            <p key={e} className="mt-3 animate-rise text-sm leading-relaxed text-foreground/85">{RESPONSE[e].text}</p>
            {RESPONSE[e].kind && <p className="mt-2 text-xs text-muted-foreground">{RESPONSE[e].kind}</p>}

            <dl className="mt-6 divide-y divide-border border-y border-border">
              <Stat k="Annual inspection" v={inspection} tone={e === "fail" ? "fail" : e === "collision" ? "warn" : "ok"} />
              <Stat k="Vehicle maintenance" v={maintenance} tone={maintenance === "Current" ? "ok" : "fail"} />
              <Stat k="Operating authorization" v={av.status === "authorized" ? "Active" : "Restricted"} tone={statusTone} />
            </dl>

            <div className="mt-4">
              <Disclosure label="View Inspection Requirements">
                <Bullets items={["Annual vehicle safety inspections", "Sensor functionality", "Braking and steering performance", "Power system reliability", "Approved software verification", "Continued ability to achieve MRC", "Annual sensor calibration, or more frequently if required by the manufacturer", "Pre-trip autonomous inspection and calibration", "Maintenance, repair, and calibration records", "Inspections following collisions, system failures, or vehicle modifications", "Continued operation within the approved ODD"]} />
              </Disclosure>
              <Disclosure label="Compliance Records">
                <Toggle label="Sensor calibration current" checked={c.calibration} onChange={(calibration) => av.setCompliance({ calibration })} />
                <Toggle label="Software approved" checked={c.software} onChange={(software) => av.setCompliance({ software })} />
                <Toggle label="Maintenance records complete" checked={c.maintenance} onChange={(maintenance) => av.setCompliance({ maintenance })} />
                <Toggle label="Pre-trip inspection passed" checked={c.pretrip} onChange={(pretrip) => av.setCompliance({ pretrip })} />
              </Disclosure>
              <Disclosure label="Regulatory Oversight">
                <p className="mb-2">The National Highway Traffic Safety Administration (NHTSA) and local transportation authorities oversee certification, compliance, and enforcement. Depending on severity, enforcement actions may include:</p>
                <Bullets items={["Warnings", "Suspension", "Financial penalties", "Investigations"]} />
              </Disclosure>
              <p className="mt-2 text-[11px] text-muted-foreground/60">Reset Event restores the demonstration only. Real manufacturers cannot bypass required corrective actions.</p>
            </div>

            <PrimaryButton className="mt-auto w-full" onClick={() => navigate({ to: "/summary" })}>View Certification Summary <ArrowRight className="h-4 w-4" /></PrimaryButton>
          </aside>
      </div>
    </StageShell>
  );
}

function Stat({ k, v, tone }: { k: string; v: string; tone: Tone }) {
  return (
    <div className="flex items-center justify-between py-3 text-sm">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className={cn("font-semibold", toneText[tone])}>{v}</dd>
    </div>
  );
}
