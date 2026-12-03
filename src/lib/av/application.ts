// Vehicle application file: one JSON file a manufacturer submits to pre-fill every stage.
import { z } from "zod";
import type { Compliance, DeploymentEvidence, Odd, SafetyEvidence } from "./model";

const region = z.enum(["pgh", "sf", "phx"]);
const road = z.enum(["urban", "suburban", "highway"]);
const weather = z.enum(["clear", "rain", "snow", "fog"]);

const schema = z.object({
  format: z.literal("av-certify-application"),
  version: z.literal(1),
  manufacturer: z.string().min(1),
  vehicle: z.string().min(1),
  odd: z.object({
    regions: z.array(region).min(1),
    roads: z.array(road).min(1),
    weather: z.array(weather).min(1),
    days: z.string(),
    hours: z.string(),
    night: z.boolean(),
    tempMin: z.number(),
    tempMax: z.number(),
    visibility: z.number().positive(),
    wind: z.number().nonnegative(),
    lightTraffic: z.boolean(),
    heavyTraffic: z.boolean(),
    pedestrians: z.boolean(),
    construction: z.boolean(),
  }),
  safetyTesting: z.object({
    simulatedScenarios: z.number().int().nonnegative(),
    hardwareValidation: z.boolean(),
    softwareValidation: z.boolean(),
    redundancyValidation: z.boolean(),
    mrcValidation: z.boolean(),
    backupSystems: z.boolean(),
    controlledEnvironmentTesting: z.boolean(),
    closedCourseTesting: z.boolean(),
    publicRoadTestingPlan: z.boolean(),
    safetyPlanApproved: z.boolean(),
  }),
  publicRoadTesting: z.object({
    milesByRegion: z.partialRecord(region, z.number().nonnegative()),
    hardwareTestingPassed: z.boolean(),
    softwareTestingPassed: z.boolean(),
    redundancySatisfied: z.boolean(),
    mrcSatisfied: z.boolean(),
    allIncidentsReported: z.boolean(),
    allDefectsResolved: z.boolean(),
  }),
  maintenance: z.object({
    sensorCalibration: z.boolean(),
    softwareUpToDate: z.boolean(),
    scheduledMaintenance: z.boolean(),
    preTripInspection: z.boolean(),
  }),
});

export type ApplicationFile = z.infer<typeof schema>;

export interface Application {
  manufacturer: string;
  vehicle: string;
  odd: Odd;
  backup: boolean;
  safety: SafetyEvidence;
  evidence: DeploymentEvidence;
  compliance: Compliance;
}

export type ParseResult = { ok: true; app: Application } | { ok: false; error: string };

/** Reads an uploaded application file. Every field must be present; nothing is guessed. */
export function parseApplication(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't a valid application file (it couldn't be read as JSON)." };
  }
  const r = schema.safeParse(raw);
  if (!r.success) {
    const issue = r.error.issues[0];
    return { ok: false, error: `The file is missing or has an invalid value for "${issue?.path.join(".") || "format"}".` };
  }
  const f = r.data;
  const s = f.safetyTesting;
  const p = f.publicRoadTesting;
  const m = f.maintenance;
  return {
    ok: true,
    app: {
      manufacturer: f.manufacturer,
      vehicle: f.vehicle,
      odd: { ...f.odd },
      backup: s.backupSystems,
      safety: {
        scenarios: s.simulatedScenarios,
        hardware: s.hardwareValidation,
        software: s.softwareValidation,
        // Redundancy cannot be validated with backup systems disabled.
        redundancy: s.redundancyValidation && s.backupSystems,
        mrc: s.mrcValidation,
        controlled: s.controlledEnvironmentTesting,
        closedCourse: s.closedCourseTesting,
        planSubmitted: s.publicRoadTestingPlan,
        safetyPlan: s.safetyPlanApproved,
      },
      evidence: {
        regionMiles: { ...p.milesByRegion },
        hardware: p.hardwareTestingPassed,
        software: p.softwareTestingPassed,
        redundancy: p.redundancySatisfied,
        mrc: p.mrcSatisfied,
        incidentsReported: p.allIncidentsReported,
        defectsResolved: p.allDefectsResolved,
      },
      compliance: { calibration: m.sensorCalibration, software: m.softwareUpToDate, maintenance: m.scheduledMaintenance, pretrip: m.preTripInspection },
    },
  };
}
