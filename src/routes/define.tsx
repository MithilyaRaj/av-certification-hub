import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { StageShell } from "@/components/av/Shell";
import { Environment, type Preview } from "@/components/av/Environment";
import { Bullets, Chip, Disclosure, PrimaryButton, Segmented, StageHeader, Toggle } from "@/components/av/ui";
import { REGIONS, ROADS, WEATHER, regionName, type RegionId } from "@/lib/av/model";
import { useAv } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/define")({
  head: () => ({
    meta: [
      { title: "Define the ODD — AV Certify" },
      { name: "description", content: "Establish where a Level 4 autonomous vehicle may operate: its Operational Design Domain." },
      { property: "og:title", content: "Define the ODD — AV Certify" },
      { property: "og:description", content: "Every Level 4 vehicle must operate within a clearly defined, validated Operational Design Domain." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DefinePage,
});

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function DefinePage() {
  const av = useAv();
  const navigate = useNavigate();
  const { odd } = av;
  const [preview, setPreview] = useState<Preview>("clear");
  const [viewRegion, setViewRegion] = useState<RegionId | null>(null);
  const shownRegion = viewRegion && odd.regions.includes(viewRegion) ? viewRegion : (odd.regions[0] ?? "pgh");
  const within = preview === "night" ? odd.night : odd.weather.includes(preview);
  const valid = odd.regions.length > 0 && odd.roads.length > 0 && odd.weather.length > 0;
  const confirmed = av.approvedOdd !== null && !av.oddPendingRevalidation;

  return (
    <StageShell>
      <div className="mx-auto grid h-full max-w-[1500px] grid-cols-1 gap-6 px-4 py-5 lg:min-h-[600px] lg:grid-cols-[minmax(0,1.75fr)_minmax(360px,1fr)] lg:gap-10 lg:px-8 lg:py-8">
        <section className="relative flex min-h-[380px] min-w-0 flex-col lg:min-h-0">
          <Environment region={shownRegion} preview={preview} className="flex-1" />
          <div className="absolute left-4 top-16 flex items-center gap-2 text-sm text-foreground sm:left-6 sm:top-6">
            <MapPin className="h-4 w-4 text-primary" />
            {odd.regions.length > 1 ? (
              <Segmented size="md" value={shownRegion} onChange={(r) => setViewRegion(r)} options={odd.regions.map((r) => ({ id: r, label: regionName(r) }))} />
            ) : (
              <span className="font-medium">{regionName(shownRegion)}</span>
            )}
          </div>
          <div className={cn("absolute right-4 top-4 rounded-md border px-3 py-2 sm:right-6 sm:top-6 sm:px-4 text-xs font-semibold tracking-[0.15em] backdrop-blur transition", within ? "border-success/50 bg-background/40 text-success" : "border-warning/60 bg-background/50 text-warning")}>
            {within ? "WITHIN APPROVED ODD" : "OUTSIDE ODD · FALLBACK REQUIRED"}
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 sm:bottom-6 sm:left-6 sm:right-auto">
            <span className="hidden text-[11px] font-semibold tracking-[0.2em] text-foreground/70 sm:inline">PREVIEW CONDITIONS</span>
            <Segmented value={preview} onChange={setPreview} options={[
              { id: "clear", label: "Clear" }, { id: "rain", label: "Rain" }, { id: "snow", label: "Snow" }, { id: "fog", label: "Fog" }, { id: "night", label: "Night" },
            ]} />
          </div>
        </section>

        <aside className="flex min-w-0 flex-col pr-1 lg:overflow-y-auto">
          <StageHeader n="01" title="Where Can Your Vehicle Operate?" sub="Every Level 4 autonomous vehicle must operate within a clearly defined and validated Operational Design Domain (ODD)." />

          <div className="mt-8 space-y-6">
            <Field label="Deployment Region">
              {REGIONS.map((r) => (
                <Chip key={r.id} active={odd.regions.includes(r.id)} onClick={() => av.setOdd({ regions: toggle(odd.regions, r.id) })}>{r.name}</Chip>
              ))}
            </Field>
            <Field label="Road Types">
              {ROADS.map((r) => (
                <Chip key={r.id} active={odd.roads.includes(r.id)} onClick={() => av.setOdd({ roads: toggle(odd.roads, r.id) })}>{r.name}</Chip>
              ))}
            </Field>
            <Field label="Environmental Conditions">
              {WEATHER.map((w) => (
                <Chip key={w.id} active={odd.weather.includes(w.id)} onClick={() => { av.setOdd({ weather: toggle(odd.weather, w.id) }); setPreview(w.id); }}>{w.name}</Chip>
              ))}
            </Field>
          </div>

          <div className="mt-6">
            <Disclosure label="Advanced Conditions">
              <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                <Row k="Operating days" v={odd.days} />
                <Row k="Operating hours" v={odd.hours} />
                <Stepper k="Min temperature" v={odd.tempMin} unit="°C" step={5} onChange={(tempMin) => av.setOdd({ tempMin })} />
                <Stepper k="Max temperature" v={odd.tempMax} unit="°C" step={5} onChange={(tempMax) => av.setOdd({ tempMax })} />
                <Stepper k="Min visibility" v={odd.visibility} unit="m" step={50} onChange={(visibility) => av.setOdd({ visibility: Math.max(50, visibility) })} />
                <Stepper k="Max wind" v={odd.wind} unit="km/h" step={5} onChange={(wind) => av.setOdd({ wind: Math.max(0, wind) })} />
              </div>
              <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                <Toggle label="Nighttime operation" checked={odd.night} onChange={(night) => av.setOdd({ night })} />
                <Toggle label="Light traffic" checked={odd.lightTraffic} onChange={(lightTraffic) => av.setOdd({ lightTraffic })} />
                <Toggle label="Heavy traffic" checked={odd.heavyTraffic} onChange={(heavyTraffic) => av.setOdd({ heavyTraffic })} />
                <Toggle label="Pedestrian environments" checked={odd.pedestrians} onChange={(pedestrians) => av.setOdd({ pedestrians })} />
                <Toggle label="Construction zones" checked={odd.construction} onChange={(construction) => av.setOdd({ construction })} />
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground/70">Operating limits are hypothetical manufacturer-defined settings, not universal policy requirements.</p>
            </Disclosure>
            <Disclosure label="View Policy Requirements">
              <Bullets items={[
                "Manufacturers must define the geographical areas and road types in which the vehicle intends to operate.",
                "Manufacturers must specify permissible operating days and times.",
                "Manufacturers must define acceptable environmental and traffic conditions.",
                "The vehicle must continuously monitor whether it remains within its approved ODD.",
                "Operating outside the approved ODD requires automatic fallback procedures.",
                "Expanding an approved ODD requires additional validation and approval.",
              ]} />
            </Disclosure>
          </div>

          <div className="mt-auto border-t border-border pt-5">
            <div className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">ODD SUMMARY</div>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {odd.regions.map(regionName).join(" & ") || "No region"} · {odd.roads.map((r) => ROADS.find((x) => x.id === r)?.name).join(", ") || "No roads"} · {odd.weather.map((w) => WEATHER.find((x) => x.id === w)?.name).join(", ") || "No conditions"} · {odd.hours}
            </p>
            {av.oddPendingRevalidation && (
              <p className="mt-3 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
                This expands the approved ODD. Additional validation and approval are required — safety validation must be repeated.
              </p>
            )}
            <PrimaryButton className="mt-4 w-full" disabled={!valid} onClick={() => { av.confirmOdd(); navigate({ to: "/test" }); }}>
              {av.oddPendingRevalidation ? "Submit Expanded ODD for Validation" : confirmed ? "Continue" : "Confirm ODD & Continue"} <ArrowRight className="h-4 w-4" />
            </PrimaryButton>
          </div>
        </aside>
      </div>
    </StageShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2.5 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">{label.toUpperCase()}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-center justify-between py-1.5"><span>{k}</span><span className="text-foreground">{v}</span></div>
);
function Stepper({ k, v, unit, step, onChange }: { k: string; v: number; unit: string; step: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span>{k}</span>
      <span className="flex items-center gap-1 text-foreground">
        <button type="button" aria-label={`Decrease ${k}`} onClick={() => onChange(v - step)} className="h-6 w-6 rounded border border-border hover:border-primary">−</button>
        <span className="tabular w-16 text-center">{v} {unit}</span>
        <button type="button" aria-label={`Increase ${k}`} onClick={() => onChange(v + step)} className="h-6 w-6 rounded border border-border hover:border-primary">+</button>
      </span>
    </div>
  );
}
