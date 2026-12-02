import { createContext, useContext, useState, type ReactNode } from "react";
import {
  DEMO_COMPLIANCE, DEMO_ODD, DEMO_SAFETY, EMPTY_SAFETY, allOk, deploymentChecks, loadCase,
  oddExpands, operatingStatus, permitChecks,
  type CaseId, type Compliance, type DeploymentEvidence, type MonitorEvent, type Odd, type SafetyEvidence,
} from "./model";

export type Mode = "demo" | "manual";
export type ScenarioId = "normal" | "sensor" | "odd" | "pedestrian";

interface State {
  mode: Mode;
  odd: Odd;
  approvedOdd: Odd | null;
  scenario: ScenarioId;
  backup: boolean;
  safety: SafetyEvidence;
  permitEvaluated: boolean;
  caseId: CaseId;
  evidence: DeploymentEvidence;
  deployEvaluated: boolean;
  event: MonitorEvent;
  compliance: Compliance;
  runKey: number;
}

function initial(mode: Mode): State {
  const odd = DEMO_ODD;
  return {
    mode,
    odd,
    approvedOdd: mode === "demo" ? DEMO_ODD : null,
    scenario: "normal",
    backup: true,
    safety: mode === "demo" ? DEMO_SAFETY : EMPTY_SAFETY,
    permitEvaluated: false,
    caseId: "C",
    evidence: loadCase("C", odd.regions),
    deployEvaluated: false,
    event: "none",
    compliance: DEMO_COMPLIANCE,
    runKey: 0,
  };
}

function useAvState() {
  const [s, setS] = useState<State>(() => initial("manual"));
  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch }));

  const permit = permitChecks(s.safety);
  const permitApproved = allOk(permit);
  const oddPendingRevalidation = oddExpands(s.approvedOdd, s.odd);
  const deploy = deploymentChecks({ ev: s.evidence, regions: s.odd.regions, permitApproved, oddPendingRevalidation });
  const deploymentApproved = allOk(deploy);
  const status = operatingStatus({ deploymentApproved, event: s.event, compliance: s.compliance });

  const actions = {
    start: (mode: Mode) => setS(initial(mode)),
    setOdd: (patch: Partial<Odd>) =>
      setS((p) => {
        const odd = { ...p.odd, ...patch };
        const regionsChanged = patch.regions !== undefined;
        return {
          ...p,
          odd,
          permitEvaluated: false,
          deployEvaluated: false,
          evidence: regionsChanged ? loadCase(p.caseId, odd.regions) : p.evidence,
        };
      }),
    // Confirming an expanded ODD never silently extends authorization: validation evidence must be re-established.
    confirmOdd: () =>
      setS((p) =>
        oddExpands(p.approvedOdd, p.odd)
          ? { ...p, approvedOdd: p.odd, safety: { ...p.safety, hardware: false, software: false, redundancy: false, mrc: false }, permitEvaluated: false, deployEvaluated: false }
          : { ...p, approvedOdd: p.odd },
      ),
    resetOdd: () => setS((p) => ({ ...p, odd: DEMO_ODD, approvedOdd: p.approvedOdd ? DEMO_ODD : null, safety: p.mode === "demo" ? DEMO_SAFETY : p.safety, evidence: loadCase(p.caseId, DEMO_ODD.regions), permitEvaluated: false, deployEvaluated: false })),
    setScenario: (scenario: ScenarioId) => setS((p) => ({ ...p, scenario, runKey: p.runKey + 1 })),
    replay: () => setS((p) => ({ ...p, runKey: p.runKey + 1 })),
    setBackup: (backup: boolean) =>
      setS((p) => ({ ...p, backup, runKey: p.runKey + 1, safety: { ...p.safety, redundancy: backup ? (p.mode === "demo" ? true : p.safety.redundancy) : false }, permitEvaluated: false })),
    setSafety: (patch: Partial<SafetyEvidence>) => setS((p) => ({ ...p, safety: { ...p.safety, ...patch }, permitEvaluated: false, deployEvaluated: false })),
    evaluatePermit: () => set({ permitEvaluated: true }),
    resetTest: () => setS((p) => ({ ...p, scenario: "normal", backup: true, safety: p.mode === "demo" ? DEMO_SAFETY : EMPTY_SAFETY, permitEvaluated: false, runKey: p.runKey + 1 })),
    setCase: (caseId: CaseId) => setS((p) => ({ ...p, caseId, evidence: loadCase(caseId, p.odd.regions), deployEvaluated: false })),
    setEvidence: (patch: Partial<DeploymentEvidence>) => setS((p) => ({ ...p, evidence: { ...p.evidence, ...patch }, deployEvaluated: false })),
    evaluateDeploy: () => set({ deployEvaluated: true }),
    resetCertify: () => setS((p) => ({ ...p, caseId: "C", evidence: loadCase("C", p.odd.regions), deployEvaluated: false })),
    setEvent: (event: MonitorEvent) => set({ event }),
    setCompliance: (patch: Partial<Compliance>) => setS((p) => ({ ...p, compliance: { ...p.compliance, ...patch } })),
    resetMonitor: () => set({ event: "none", compliance: DEMO_COMPLIANCE }),
  };

  return { ...s, permit, permitApproved, oddPendingRevalidation, deploy, deploymentApproved, status, ...actions };
}

type Av = ReturnType<typeof useAvState>;
const Ctx = createContext<Av | null>(null);

export function AvProvider({ children }: { children: ReactNode }) {
  const v = useAvState();
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useAv(): Av {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAv outside AvProvider");
  return v;
}

export const STAGES = [
  { n: "01", key: "define", name: "Define", path: "/define" },
  { n: "02", key: "test", name: "Test", path: "/test" },
  { n: "03", key: "certify", name: "Certify", path: "/certify" },
  { n: "04", key: "monitor", name: "Monitor", path: "/monitor" },
  { n: "05", key: "summary", name: "Summary", path: "/summary" },
] as const;
export type StagePath = (typeof STAGES)[number]["path"];

