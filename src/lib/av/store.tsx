import { createContext, useContext, useState, type ReactNode } from "react";
import {
  DEMO_COMPLIANCE, DEMO_ODD, DEMO_SAFETY, EMPTY_COMPLIANCE, EMPTY_EVIDENCE, EMPTY_ODD, EMPTY_SAFETY, allOk, deploymentChecks, loadCase,
  oddExpands, operatingStatus, permitChecks,
  type CaseId, type Compliance, type DeploymentEvidence, type MonitorEvent, type Odd, type SafetyEvidence,
} from "./model";
import type { Application } from "./application";

export type Mode = "demo" | "manual";
export type ScenarioId = "normal" | "sensor" | "odd" | "pedestrian";

interface State {
  mode: Mode;
  odd: Odd;
  approvedOdd: Odd | null;
  scenario: ScenarioId;
  backup: boolean;
  safety: SafetyEvidence;
  caseId: CaseId;
  evidence: DeploymentEvidence;
  event: MonitorEvent;
  compliance: Compliance;
  runKey: number;
  /** Uploaded vehicle application, when the session started from a file. */
  application: Application | null;
}

function initial(mode: Mode): State {
  const demo = mode === "demo";
  const odd = demo ? DEMO_ODD : EMPTY_ODD;
  return {
    mode,
    odd,
    approvedOdd: mode === "demo" ? DEMO_ODD : null,
    scenario: "normal",
    backup: true,
    safety: mode === "demo" ? DEMO_SAFETY : EMPTY_SAFETY,
    caseId: "C",
    evidence: demo ? loadCase("C", odd.regions) : EMPTY_EVIDENCE,
    event: "none",
    compliance: demo ? DEMO_COMPLIANCE : EMPTY_COMPLIANCE,
    runKey: 0,
    application: null,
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
    // An uploaded file fills every stage; nothing is approved until the user confirms the ODD.
    loadApplication: (application: Application) =>
      setS({ ...initial("manual"), application, odd: application.odd, backup: application.backup, safety: application.safety, evidence: application.evidence, compliance: application.compliance }),
    setOdd: (patch: Partial<Odd>) =>
      setS((p) => {
        const odd = { ...p.odd, ...patch };
        const regionsChanged = patch.regions !== undefined;
        return {
          ...p,
          odd,
                      evidence: regionsChanged && p.mode === "demo" ? loadCase(p.caseId, odd.regions) : p.evidence,
        };
      }),
    // Confirming an expanded ODD never silently extends authorization: validation evidence must be re-established.
    confirmOdd: () =>
      setS((p) =>
        oddExpands(p.approvedOdd, p.odd)
          ? { ...p, approvedOdd: p.odd, safety: { ...p.safety, hardware: false, software: false, redundancy: false, mrc: false } }
          : { ...p, approvedOdd: p.odd },
      ),
    resetOdd: () => setS((p) => { const odd = p.application?.odd ?? (p.mode === "demo" ? DEMO_ODD : EMPTY_ODD); return { ...p, odd, approvedOdd: p.approvedOdd ? odd : null, safety: p.application?.safety ?? (p.mode === "demo" ? DEMO_SAFETY : p.safety), evidence: p.application?.evidence ?? (p.mode === "demo" ? loadCase(p.caseId, odd.regions) : EMPTY_EVIDENCE) }; }),
    setScenario: (scenario: ScenarioId) => setS((p) => ({ ...p, scenario, runKey: p.runKey + 1 })),
    replay: () => setS((p) => ({ ...p, runKey: p.runKey + 1 })),
    setBackup: (backup: boolean) =>
      setS((p) => ({ ...p, backup, runKey: p.runKey + 1, safety: { ...p.safety, redundancy: backup ? (p.mode === "demo" ? true : p.safety.redundancy) : false } })),
    setSafety: (patch: Partial<SafetyEvidence>) => setS((p) => ({ ...p, safety: { ...p.safety, ...patch }, runKey: p.runKey + 1 })),
    resetTest: () => setS((p) => ({ ...p, scenario: "normal", backup: p.application?.backup ?? true, safety: p.application?.safety ?? (p.mode === "demo" ? DEMO_SAFETY : EMPTY_SAFETY), runKey: p.runKey + 1 })),
    setCase: (caseId: CaseId) => setS((p) => ({ ...p, caseId, evidence: loadCase(caseId, p.odd.regions) })),
    setEvidence: (patch: Partial<DeploymentEvidence>) => setS((p) => ({ ...p, evidence: { ...p.evidence, ...patch } })),
    resetCertify: () => setS((p) => ({ ...p, caseId: "C", evidence: p.application?.evidence ?? (p.mode === "demo" ? loadCase("C", p.odd.regions) : EMPTY_EVIDENCE) })),
    setEvent: (event: MonitorEvent) => set({ event }),
    setCompliance: (patch: Partial<Compliance>) => setS((p) => ({ ...p, compliance: { ...p.compliance, ...patch } })),
    resetMonitor: () => setS((p) => ({ ...p, event: "none", compliance: p.application?.compliance ?? (p.mode === "demo" ? DEMO_COMPLIANCE : EMPTY_COMPLIANCE) })),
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

