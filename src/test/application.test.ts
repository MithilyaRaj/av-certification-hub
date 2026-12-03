import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseApplication } from "@/lib/av/application";
import { allOk, deploymentChecks, permitChecks } from "@/lib/av/model";

const sample = readFileSync("public/samples/av-01-application.json", "utf8");
const failing = readFileSync("public/samples/av-02-unresolved-failures.json", "utf8");

function decide(text: string) {
  const r = parseApplication(text);
  if (!r.ok) throw new Error(r.error);
  const permitApproved = allOk(permitChecks(r.app.safety));
  return { permitApproved, deploy: allOk(deploymentChecks({ ev: r.app.evidence, regions: r.app.odd.regions, permitApproved, oddPendingRevalidation: false })) };
}

describe("vehicle application file", () => {
  it("the complete sample earns a permit and deployment", () => {
    expect(decide(sample)).toEqual({ permitApproved: true, deploy: true });
  });
  it("the unresolved-failures sample is denied deployment despite 65,000 miles", () => {
    expect(decide(failing).deploy).toBe(false);
  });
  it("rejects a file that is not JSON", () => {
    expect(parseApplication("hello").ok).toBe(false);
  });
  it("rejects a file with a missing section", () => {
    const f = JSON.parse(sample);
    delete f.maintenance;
    expect(parseApplication(JSON.stringify(f)).ok).toBe(false);
  });
  it("redundancy is not validated when backup systems are off", () => {
    const f = JSON.parse(sample);
    f.safetyTesting.backupSystems = false;
    const r = parseApplication(JSON.stringify(f));
    expect(r.ok && r.app.safety.redundancy).toBe(false);
  });
});
