import { describe, it, expect } from "vitest";
import { parseFilterForm, countActiveFilters } from "../src/ui/filterForm.js";
import { filterFeatures, buildEarthquakesQuery } from "../src/api/earthquakes.js";

describe("parseFilterForm", () => {
  it("formular gol -> fara filtre", () => {
    expect(parseFilterForm({})).toEqual({ filters: {}, errors: {} });
    expect(parseFilterForm({ minMag: "", from: "  " })).toEqual({ filters: {}, errors: {} });
  });
  it("converteste numere (si cu virgula) si zile complete", () => {
    const { filters, errors } = parseFilterForm({
      minMag: "4,5", maxMag: "7", minDepth: "60", maxDepth: "200", from: "2000-01-01", to: "2020-12-31",
    });
    expect(errors).toEqual({});
    expect(filters).toEqual({
      minMag: 4.5, maxMag: 7, minDepth: 60, maxDepth: 200,
      from: "2000-01-01T00:00:00.000Z", to: "2020-12-31T23:59:59.999Z",
    });
  });
  it("respinge valori in afara limitelor sau ne-numerice", () => {
    const { filters, errors } = parseFilterForm({ minMag: "abc", maxDepth: "900" });
    expect(filters).toEqual({});
    expect(errors.minMag).toMatch(/număr/);
    expect(errors.maxDepth).toMatch(/între 0 și 700/);
  });
  it("respinge intervale inversate", () => {
    expect(parseFilterForm({ minMag: "5", maxMag: "4" }).errors.maxMag).toBeTruthy();
    expect(parseFilterForm({ minDepth: "100", maxDepth: "50" }).errors.maxDepth).toBeTruthy();
    expect(parseFilterForm({ from: "2020-01-01", to: "2019-01-01" }).errors.to).toBeTruthy();
  });
  it("aceeasi zi la from si to e valida", () => {
    expect(parseFilterForm({ from: "2004-10-27", to: "2004-10-27" }).errors).toEqual({});
  });
  it("respinge date invalide", () => {
    expect(parseFilterForm({ from: "27.10.2004" }).errors.from).toBeTruthy();
  });
  it("numara filtrele active", () => {
    expect(countActiveFilters({ minMag: 4, from: "x" })).toBe(2);
    expect(countActiveFilters({})).toBe(0);
  });
});

describe("filtrele aplicate in client", () => {
  const f = (depth_km, magnitude) => ({ properties: { event_time: "2010-01-01T00:00:00Z", depth_km, magnitude } });
  const data = [f(10, 3), f(80, 4.5), f(130, 5.5), f(150, 7)];
  it("minDepth si maxMag (nesuportate de server)", () => {
    expect(filterFeatures(data, { minDepth: 60, maxMag: 6 }).map((x) => x.properties.depth_km)).toEqual([80, 130]);
  });
  it("minDepth nu ajunge in query-ul catre server", () => {
    expect(buildEarthquakesQuery({ minDepth: 60, maxDepth: 200 })).toBe("maxDepth=200");
  });
});
