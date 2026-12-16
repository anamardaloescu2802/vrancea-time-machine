import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { haversineKm, validateNearParams, buildNearQuery, filterNear } from "../src/api/nearby.js";

const mock = JSON.parse(readFileSync(new URL("../src/mocks/earthquakes.geojson", import.meta.url), "utf8"));

describe("haversineKm", () => {
  it("distante cunoscute", () => {
    expect(haversineKm(26.1, 44.43, 26.1, 44.43)).toBe(0);
    // Bucuresti -> Focsani ~ 160 km
    expect(haversineKm(26.1025, 44.4268, 27.1833, 45.6967)).toBeCloseTo(166, -1);
    // 1 grad de latitudine ~ 111.2 km
    expect(haversineKm(0, 0, 0, 1)).toBeCloseTo(111.2, 0);
  });
});

describe("validateNearParams", () => {
  it("parametri valizi, cu virgula si minMag optional", () => {
    expect(validateNearParams({ lat: "45,7", lon: "26.6", radius: "50", minMag: "" }))
      .toEqual({ params: { lat: 45.7, lon: 26.6, radius: 50 }, errors: {} });
    expect(validateNearParams({ lat: 45.7, lon: 26.6, radius: 50, minMag: 4 }).params.minMag).toBe(4);
  });
  it("cere punctul si raza", () => {
    const { params, errors } = validateNearParams({});
    expect(params).toBeNull();
    expect(errors.point).toMatch(/punct/);
    expect(errors.radius).toBeTruthy();
  });
  it("aceleasi limite ca serverul (raza 1..1000 km)", () => {
    expect(validateNearParams({ lat: 45, lon: 26, radius: 0 }).errors.radius).toBeTruthy();
    expect(validateNearParams({ lat: 45, lon: 26, radius: 1001 }).errors.radius).toBeTruthy();
    expect(validateNearParams({ lat: 95, lon: 26, radius: 50 }).errors.point).toMatch(/Latitudinea/);
    expect(validateNearParams({ lat: 45, lon: 200, radius: 50 }).errors.point).toMatch(/Longitudinea/);
    expect(validateNearParams({ lat: 45, lon: 26, radius: 50, minMag: "x" }).errors.minMag).toBeTruthy();
  });
});

describe("buildNearQuery", () => {
  it("include minMag doar daca e dat", () => {
    expect(buildNearQuery({ lat: 45.7, lon: 26.6, radius: 50 })).toBe("lat=45.7&lon=26.6&radius=50");
    expect(buildNearQuery({ lat: 45.7, lon: 26.6, radius: 50, minMag: 4 })).toBe("lat=45.7&lon=26.6&radius=50&minMag=4");
  });
});

describe("filterNear (mod offline)", () => {
  it("rezultatele sunt in raza, peste minMag si sortate dupa distanta", () => {
    const out = filterNear(mock.features, { lat: 45.7, lon: 26.6, radius: 50, minMag: 4 });
    expect(out.length).toBeGreaterThan(0);
    for (const f of out) {
      expect(f.properties.distance_km).toBeLessThanOrEqual(50);
      expect(f.properties.magnitude).toBeGreaterThanOrEqual(4);
    }
    const d = out.map((f) => f.properties.distance_km);
    expect([...d].sort((a, b) => a - b)).toEqual(d);
  });
});
