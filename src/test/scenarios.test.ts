import { describe, expect, it } from "vitest";
import { FULL_VALIDATION, getScript } from "@/lib/av/scenarios";

describe("scenario outcomes follow validation evidence", () => {
  it("all scenarios pass with full validation and backups", () => {
    for (const id of ["normal", "sensor", "odd", "pedestrian"] as const) expect(getScript(id, true).pass).toBe(true);
  });
  it("normal operation fails without hardware or software validation", () => {
    expect(getScript("normal", true, { ...FULL_VALIDATION, hardware: false }).pass).toBe(false);
    expect(getScript("normal", true, { ...FULL_VALIDATION, software: false }).pass).toBe(false);
  });
  it("sensor failure fails without backups or redundancy validation", () => {
    expect(getScript("sensor", false).pass).toBe(false);
    expect(getScript("sensor", true, { ...FULL_VALIDATION, redundancy: false }).pass).toBe(false);
  });
  it("ODD violation fails without MRC validation", () => {
    expect(getScript("odd", true, { ...FULL_VALIDATION, mrc: false }).pass).toBe(false);
  });
  it("pedestrian crossing fails without software validation", () => {
    expect(getScript("pedestrian", true, { ...FULL_VALIDATION, software: false }).pass).toBe(false);
  });
});
