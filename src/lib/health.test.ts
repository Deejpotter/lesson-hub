import { describe, expect, it } from "vitest";
import { healthReport } from "./health";

describe("healthReport", () => {
  it("reports ok with the short commit", () => {
    expect(healthReport({ SOURCE_COMMIT: "5edcb1a9f00d" })).toEqual({ status: "ok", commit: "5edcb1a" });
  });

  it("says unknown when no commit is set", () => {
    expect(healthReport({})).toEqual({ status: "ok", commit: "unknown" });
    expect(healthReport({ SOURCE_COMMIT: "  " })).toEqual({ status: "ok", commit: "unknown" });
  });
});
