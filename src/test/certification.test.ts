import { describe, expect, it } from "vitest";
import { DEMO_COMPLIANCE, DEMO_ODD, DEMO_SAFETY, allOk, deploymentChecks, loadCase, oddExpands, operatingStatus, permitChecks } from "@/lib/av/model";

const regions = DEMO_ODD.regions;
const deploy = (id: "A" | "B" | "C", extra: Partial<{ permitApproved: boolean; oddPendingRevalidation: boolean }> = {}) =>
  allOk(deploymentChecks({ ev: loadCase(id, regions), regions, permitApproved: true, oddPendingRevalidation: false, ...extra }));

describe("certification rules", () => {
  it("denies Case A for insufficient mileage", () => expect(deploy("A")).toBe(false));
  it("denies Case B despite 650,000 miles", () => expect(deploy("B")).toBe(false));
  it("approves Case C", () => expect(deploy("C")).toBe(true));
  it("denies deployment without a testing permit", () => expect(deploy("C", { permitApproved: false })).toBe(false));
  it("splits Case C demo miles 300k / 250k", () => expect(loadCase("C", regions).regionMiles).toEqual({ pgh: 300_000, phx: 250_000 }));
  it("requires 100+ scenarios for the testing permit", () => {
    expect(allOk(permitChecks(DEMO_SAFETY))).toBe(true);
    expect(allOk(permitChecks({ ...DEMO_SAFETY, scenarios: 99 }))).toBe(false);
  });
  it("fails the permit when redundancy fails", () => expect(allOk(permitChecks({ ...DEMO_SAFETY, redundancy: false }))).toBe(false));
  it("flags ODD expansion but not narrowing", () => {
    expect(oddExpands(DEMO_ODD, { ...DEMO_ODD, weather: [...DEMO_ODD.weather, "snow"] })).toBe(true);
    expect(oddExpands(DEMO_ODD, { ...DEMO_ODD, weather: ["clear"] })).toBe(false);
  });
  it("prohibits operation after a failed inspection", () =>
    expect(operatingStatus({ deploymentApproved: true, event: "fail", compliance: DEMO_COMPLIANCE })).toBe("prohibited"));
  it("never authorizes without a deployment permit", () =>
    expect(operatingStatus({ deploymentApproved: false, event: "pass", compliance: DEMO_COMPLIANCE })).toBe("none"));
});
