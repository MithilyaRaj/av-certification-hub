// Pure, deterministic certification model for AV Certify. No React here.

export type RegionId = "pgh" | "sf" | "phx";
export type RoadId = "urban" | "suburban" | "highway";
export type WeatherId = "clear" | "rain" | "snow" | "fog";

export const REGIONS: { id: RegionId; name: string; state: string }[] = [
  { id: "pgh", name: "Pittsburgh", state: "Pennsylvania" },
  { id: "sf", name: "San Francisco", state: "California" },
  { id: "phx", name: "Phoenix", state: "Arizona" },
];
export const ROADS: { id: RoadId; name: string }[] = [
  { id: "urban", name: "Urban" },
  { id: "suburban", name: "Suburban" },
  { id: "highway", name: "Highway" },
];
export const WEATHER: { id: WeatherId; name: string }[] = [
  { id: "clear", name: "Clear" },
  { id: "rain", name: "Rain" },
  { id: "snow", name: "Snow" },
  { id: "fog", name: "Fog" },
];

export const regionName = (id: RegionId) => REGIONS.find((r) => r.id === id)?.name ?? id;

export interface Odd {
  regions: RegionId[];
  roads: RoadId[];
  weather: WeatherId[];
  days: string;
  hours: string;
  night: boolean;
  tempMin: number;
  tempMax: number;
  visibility: number;
  wind: number;
  lightTraffic: boolean;
  heavyTraffic: boolean;
  pedestrians: boolean;
  construction: boolean;
}

export interface SafetyEvidence {
  scenarios: number;
  hardware: boolean;
  software: boolean;
  redundancy: boolean;
  mrc: boolean;
  controlled: boolean;
  closedCourse: boolean;
  planSubmitted: boolean;
  safetyPlan: boolean;
}

export type CaseId = "A" | "B" | "C";
export interface DeploymentEvidence {
  regionMiles: Partial<Record<RegionId, number>>;
  hardware: boolean;
  software: boolean;
  redundancy: boolean;
  mrc: boolean;
  incidentsReported: boolean;
  defectsResolved: boolean;
}

export type MonitorEvent = "none" | "pass" | "fail" | "collision" | "odd";
export interface Compliance {
  calibration: boolean;
  software: boolean;
  maintenance: boolean;
  pretrip: boolean;
}

export const MIN_SCENARIOS = 100;
export const MIN_TOTAL_MILES = 50_000;
export const MIN_REGION_MILES = 10_000;

export const DEMO_ODD: Odd = {
  regions: ["pgh", "phx"],
  roads: ["urban", "suburban"],
  weather: ["clear", "rain"],
  days: "Mon – Sun",
  hours: "6 AM – 10 PM",
  night: true,
  tempMin: 0,
  tempMax: 45,
  visibility: 200,
  wind: 40,
  lightTraffic: true,
  heavyTraffic: true,
  pedestrians: true,
  construction: false,
};

/** Blank starting point for manual certification: nothing is selected or claimed. */
export const EMPTY_ODD: Odd = {
  regions: [], roads: [], weather: [], days: "Mon – Sun", hours: "6 AM – 10 PM", night: false,
  tempMin: 0, tempMax: 35, visibility: 200, wind: 40,
  lightTraffic: false, heavyTraffic: false, pedestrians: false, construction: false,
};
export const EMPTY_EVIDENCE: DeploymentEvidence = {
  regionMiles: {}, hardware: false, software: false, redundancy: false, mrc: false, incidentsReported: false, defectsResolved: false,
};
export const EMPTY_COMPLIANCE: Compliance = { calibration: false, software: false, maintenance: false, pretrip: false };

export const DEMO_SAFETY: SafetyEvidence = {
  scenarios: 120,
  hardware: true,
  software: true,
  redundancy: true,
  mrc: true,
  controlled: true,
  closedCourse: true,
  planSubmitted: true,
  safetyPlan: true,
};

export const EMPTY_SAFETY: SafetyEvidence = {
  scenarios: 0,
  hardware: false,
  software: false,
  redundancy: false,
  mrc: false,
  controlled: false,
  closedCourse: false,
  planSubmitted: false,
  safetyPlan: false,
};

export const DEMO_COMPLIANCE: Compliance = {
  calibration: true,
  software: true,
  maintenance: true,
  pretrip: true,
};

const CASE_BASE: Record<CaseId, { total: number } & Omit<DeploymentEvidence, "regionMiles">> = {
  A: { total: 32_000, hardware: true, software: true, redundancy: true, mrc: true, incidentsReported: true, defectsResolved: true },
  B: { total: 65_000, hardware: true, software: true, redundancy: false, mrc: true, incidentsReported: true, defectsResolved: false },
  C: { total: 55_000, hardware: true, software: true, redundancy: true, mrc: true, incidentsReported: true, defectsResolved: true },
};

export const CASES: { id: CaseId; label: string; title: string }[] = [
  { id: "A", label: "Case A", title: "Insufficient Testing" },
  { id: "B", label: "Case B", title: "Unresolved Safety Failures" },
  { id: "C", label: "Case C", title: "Responsible Deployment" },
];

/** Full manufacturer record for a case, with mileage split across the selected regions. */
export function loadCase(id: CaseId, regions: RegionId[]): DeploymentEvidence {
  const { total, ...rest } = CASE_BASE[id];
  const regionMiles: Partial<Record<RegionId, number>> = {};
  const list = regions.length ? regions : (["pgh"] as RegionId[]);
  const isDemoPair = list.length === 2 && list.includes("pgh") && list.includes("phx");
  if (id === "C" && isDemoPair) {
    regionMiles.pgh = 30_000;
    regionMiles.phx = 25_000;
  } else {
    const share = Math.round(total / list.length / 100) * 100;
    list.forEach((r, i) => {
      regionMiles[r] = i === list.length - 1 ? total - share * (list.length - 1) : share;
    });
  }
  return { regionMiles, ...rest };
}

export const totalMiles = (ev: DeploymentEvidence, regions: RegionId[]) =>
  regions.reduce((s, r) => s + (ev.regionMiles[r] ?? 0), 0);

export interface Check {
  label: string;
  ok: boolean;
}

export function permitChecks(s: SafetyEvidence): Check[] {
  return [
    { label: `Preliminary simulation testing (${s.scenarios} of ${MIN_SCENARIOS}+ scenarios)`, ok: s.scenarios >= MIN_SCENARIOS },
    { label: "Hardware & software validation passed", ok: s.hardware && s.software },
    { label: "Redundancy & Minimal Risk Condition validated", ok: s.redundancy && s.mrc },
    { label: "Controlled-environment testing completed", ok: s.controlled },
    { label: "Standard closed-course testing completed", ok: s.closedCourse },
    { label: "Public-road testing plan with success criteria", ok: s.planSubmitted },
    { label: "Safety plan approved", ok: s.safetyPlan },
  ];
}

export const allOk = (c: Check[]) => c.every((x) => x.ok);

/** Deployment is approved only when every criterion holds; mileage alone never approves. */
export function deploymentChecks(args: {
  ev: DeploymentEvidence;
  regions: RegionId[];
  permitApproved: boolean;
  oddPendingRevalidation: boolean;
}): Check[] {
  const { ev, regions, permitApproved, oddPendingRevalidation } = args;
  const total = totalMiles(ev, regions);
  return [
    { label: `${total.toLocaleString("en-US")} of ${MIN_TOTAL_MILES.toLocaleString("en-US")} autonomous miles`, ok: total >= MIN_TOTAL_MILES },
    { label: `${MIN_REGION_MILES.toLocaleString("en-US")}+ miles in every deployment region`, ok: regions.length > 0 && regions.every((r) => (ev.regionMiles[r] ?? 0) >= MIN_REGION_MILES) },
    { label: "Engineering safety requirements satisfied", ok: ev.hardware && ev.software },
    { label: "MRC and redundancy requirements satisfied", ok: ev.redundancy && ev.mrc },
    { label: "All incidents, failures and emergency stops reported", ok: ev.incidentsReported },
    { label: "Identified failures and defects resolved", ok: ev.defectsResolved },
    { label: "Public-road testing authorized", ok: permitApproved },
    { label: "Testing conducted within the approved ODD", ok: !oddPendingRevalidation },
  ];
}

export type OperatingStatus = "authorized" | "prohibited" | "inspection" | "mrc" | "none";

export const STATUS_LABEL: Record<OperatingStatus, string> = {
  authorized: "Authorized to Operate",
  prohibited: "Operation Prohibited",
  inspection: "Inspection Required",
  mrc: "Minimal Risk Condition Activated",
  none: "No Deployment Permit",
};

export function operatingStatus(args: { deploymentApproved: boolean; event: MonitorEvent; compliance: Compliance }): OperatingStatus {
  const { deploymentApproved, event, compliance } = args;
  if (!deploymentApproved) return "none";
  if (event === "fail") return "prohibited";
  if (event === "collision") return "inspection";
  if (event === "odd") return "mrc";
  if (!compliance.calibration || !compliance.software || !compliance.maintenance || !compliance.pretrip) return "prohibited";
  return "authorized";
}

/** True when the edited ODD reaches beyond the previously confirmed one. */
export function oddExpands(approved: Odd | null, current: Odd): boolean {
  if (!approved) return false;
  const adds = <T,>(a: T[], b: T[]) => b.some((x) => !a.includes(x));
  return (
    adds(approved.regions, current.regions) ||
    adds(approved.roads, current.roads) ||
    adds(approved.weather, current.weather) ||
    (!approved.night && current.night) ||
    (!approved.heavyTraffic && current.heavyTraffic) ||
    (!approved.pedestrians && current.pedestrians) ||
    (!approved.construction && current.construction) ||
    current.tempMin < approved.tempMin ||
    current.tempMax > approved.tempMax ||
    current.visibility < approved.visibility ||
    current.wind > approved.wind
  );
}

export const fmt = (n: number) => n.toLocaleString("en-US");
