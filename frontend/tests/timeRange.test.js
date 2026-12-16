import { describe, it, expect } from "vitest";
import { computeFullTimeExtent, formatYearRange } from "../src/map/timeRange.js";

const f = (t) => ({ properties: { event_time: t } });

describe("computeFullTimeExtent", () => {
  it("extinde la ani intregi", () => {
    const r = computeFullTimeExtent([f("2004-10-27T20:34:36Z"), f("1990-05-30T10:40:06Z"), f("2026-11-18T00:48:55Z")]);
    expect(r.start.toISOString()).toBe("1990-01-01T00:00:00.000Z");
    expect(r.end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
  it("accepta epoch ms si ignora date invalide", () => {
    const r = computeFullTimeExtent([f(Date.UTC(2000, 5, 1)), f("nu e data"), f(null)]);
    expect(r.start.toISOString()).toBe("2000-01-01T00:00:00.000Z");
    expect(r.end.toISOString()).toBe("2001-01-01T00:00:00.000Z");
  });
  it("fara date -> null", () => {
    expect(computeFullTimeExtent([])).toBeNull();
    expect(computeFullTimeExtent()).toBeNull();
  });
});

describe("formatYearRange", () => {
  it("interval de ani, capat final exclusiv", () => {
    expect(formatYearRange(new Date("1990-01-01T00:00:00Z"), new Date("2027-01-01T00:00:00Z"))).toBe("1990 – 2026");
    expect(formatYearRange(new Date("2004-01-01T00:00:00Z"), new Date("2005-01-01T00:00:00Z"))).toBe("2004");
    expect(formatYearRange(null, null)).toBe("");
  });
});
