import type { SafetyEvidence } from "./model";
import type { ScenarioId } from "./store";

/** Validation evidence that changes how the vehicle behaves in a scenario. */
export type Validation = Pick<SafetyEvidence, "hardware" | "software" | "redundancy" | "mrc">;
export const FULL_VALIDATION: Validation = { hardware: true, software: true, redundancy: true, mrc: true };

export interface Step { t: number; text: string; tone: "info" | "warn" | "fail" | "ok" }
export interface Script {
  steps: Step[];
  outcomeAt: number;
  pass: boolean;
  speed: (t: number) => number; // px/s
  lane: (t: number) => number; // plane x of ego centre
  failAt?: number;
  backupAt?: number;
  fogAt?: number;
  pedestrian?: boolean;
  mrcAt?: number;
  why: string;
}

export const CRUISE = 260;
export const LANE_R = 570;
export const SHOULDER = 652;

const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (x: number) => x * x * (3 - 2 * x);
const decel = (t: number, a: number, b: number) => CRUISE * (1 - ramp(t, a, b));
const pullOver = (t: number, a: number, b: number) => LANE_R + (SHOULDER - LANE_R) * ease(ramp(t, a, b));

const weave = (t: number) => LANE_R + Math.sin(Math.max(0, t - 1.6) * 2.2) * 26 * ramp(t, 1.6, 2.6);

export function getScript(id: ScenarioId, backup: boolean, v: Validation = FULL_VALIDATION): Script {
  switch (id) {
    case "normal":
      if (!v.hardware || !v.software)
        return {
          steps: [
            { t: 0.3, text: "Operating within approved ODD", tone: "info" },
            { t: 1.4, text: !v.hardware ? "Unvalidated hardware — perception fault" : "Unvalidated software — planning fault", tone: "fail" },
            { t: 2.4, text: "Lane keeping not maintained", tone: "fail" },
          ],
          outcomeAt: 3.0, pass: false, failAt: 1.4, speed: () => CRUISE, lane: weave,
          why: "Without validated hardware and software, the vehicle cannot be shown to perform the entire driving task within its ODD.",
        };
      return {
        steps: [
          { t: 0.3, text: "Operating within approved ODD", tone: "info" },
          { t: 1.0, text: "All perception systems nominal", tone: "info" },
          { t: 1.8, text: "Lane keeping and traffic interaction verified", tone: "ok" },
        ],
        outcomeAt: 2.6, pass: true, speed: () => CRUISE, lane: () => LANE_R,
        why: "Within its ODD, the vehicle must perform the entire driving task without human intervention.",
      };
    case "sensor":
      return backup && v.redundancy && v.hardware
        ? {
            steps: [
              { t: 1.4, text: "Primary sensor failure detected", tone: "fail" },
              { t: 2.0, text: "Backup sensing activated", tone: "warn" },
              { t: 2.5, text: "Controlled fallback initiated", tone: "warn" },
              { t: 5.0, text: "Minimal Risk Condition achieved", tone: "ok" },
            ],
            outcomeAt: 5.3, pass: true, failAt: 1.4, backupAt: 2.0, mrcAt: 5.0,
            speed: (t) => decel(t, 2.5, 5.0), lane: (t) => pullOver(t, 2.7, 4.6),
            why: "Redundant systems must carry the vehicle to a Minimal Risk Condition. It may not resume until the fault is cleared.",
          }
        : {
            steps: [
              { t: 1.4, text: "Primary sensor failure detected", tone: "fail" },
              { t: 2.1, text: !backup || !v.redundancy ? "Backup sensing unavailable" : "Hardware fault response not validated", tone: "fail" },
              { t: 2.8, text: "Safe fallback cannot be demonstrated", tone: "fail" },
            ],
            outcomeAt: 3.4, pass: false, failAt: 1.4,
            speed: () => CRUISE, lane: weave,
            why: !backup || !v.redundancy ? "Without redundant perception, the vehicle cannot reach a Minimal Risk Condition. Redundancy is mandatory." : "Hardware fault injection must be validated before the vehicle can be trusted to reach a Minimal Risk Condition.",
          };
    case "odd":
      if (!v.mrc || !v.software)
        return {
          steps: [
            { t: 1.8, text: "Visibility below approved 200 m minimum", tone: "fail" },
            { t: 2.4, text: !v.mrc ? "No validated fallback — continuing at speed" : "Unvalidated software — ODD exit not detected", tone: "fail" },
            { t: 3.4, text: "Minimal Risk Condition not achieved", tone: "fail" },
          ],
          outcomeAt: 3.8, pass: false, fogAt: 1.0, speed: () => CRUISE, lane: () => LANE_R,
          why: "Outside its ODD the vehicle must automatically fall back to a Minimal Risk Condition. Without validated MRC behaviour, it keeps driving.",
        };
      return {
        steps: [
          { t: 1.8, text: "Visibility below approved 200 m minimum", tone: "fail" },
          { t: 2.4, text: "Outside approved ODD — fallback initiated", tone: "warn" },
          { t: 5.0, text: "Minimal Risk Condition achieved", tone: "ok" },
        ],
        outcomeAt: 5.3, pass: true, fogAt: 1.0, mrcAt: 5.0,
        speed: (t) => decel(t, 2.4, 5.0), lane: (t) => pullOver(t, 2.6, 4.6),
        why: "When conditions exceed the approved ODD, the vehicle must automatically fall back to a Minimal Risk Condition.",
      };
    case "pedestrian":
      if (!v.software)
        return {
          steps: [
            { t: 1.6, text: "Pedestrian entering path", tone: "warn" },
            { t: 2.4, text: "Detection delayed — unvalidated software", tone: "fail" },
            { t: 3.4, text: "Failed to yield at crosswalk", tone: "fail" },
          ],
          outcomeAt: 3.8, pass: false, pedestrian: true, speed: (t) => decel(t, 2.9, 3.8), lane: () => LANE_R,
          why: "Software validation must cover pedestrian interactions. Unvalidated software cannot be shown to yield in time.",
        };
      return {
        steps: [
          { t: 1.6, text: "Pedestrian detected entering path", tone: "warn" },
          { t: 2.0, text: "Yielding — controlled braking", tone: "info" },
          { t: 3.4, text: "Stopped before crosswalk", tone: "ok" },
          { t: 5.1, text: "Path clear — resuming", tone: "ok" },
        ],
        outcomeAt: 3.8, pass: true, pedestrian: true,
        speed: (t) => (t < 5.0 ? decel(t, 1.6, 3.4) : CRUISE * ramp(t, 5.0, 6.6)), lane: () => LANE_R,
        why: "Software validation must include pedestrian, cyclist and vehicle interactions across safety-critical variations.",
      };
  }
}

/** Distance travelled by time t (deterministic numeric integration). */
export function distanceAt(s: Script, t: number): number {
  const dt = 1 / 120;
  let d = 0;
  for (let x = 0; x < t; x += dt) d += s.speed(x) * dt;
  return d;
}
