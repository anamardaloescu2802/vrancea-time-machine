import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { buildEarthquakesQuery, filterFeatures } from "../src/api/earthquakes.js";
import { featureToAttributes, EARTHQUAKE_FIELDS } from "../src/map/earthquakeAttributes.js";

const mock = JSON.parse(readFileSync(new URL("../src/mocks/earthquakes.geojson", import.meta.url), "utf8"));

describe("buildEarthquakesQuery", () => {
  it("pune doar parametrii din contract, fara valori goale", () => {
    const qs = buildEarthquakesQuery({ minMag: 4, maxDepth: "", from: "2000-01-01", foo: 1 });
    expect(qs).toBe("from=2000-01-01&minMag=4");
  });
  it("transforma Date in ISO", () => {
    expect(buildEarthquakesQuery({ to: new Date("2020-01-01T00:00:00Z") }))
      .toBe("to=2020-01-01T00%3A00%3A00.000Z");
  });
  it("intoarce sir gol fara filtre", () => {
    expect(buildEarthquakesQuery()).toBe("");
  });
});

describe("mock earthquakes.geojson", () => {
  it("este un FeatureCollection cu campurile din schema", () => {
    expect(mock.type).toBe("FeatureCollection");
    expect(mock.features.length).toBeGreaterThan(0);
    const p = mock.features[0].properties;
    for (const key of ["id", "event_time", "lat", "lon", "depth_km", "magnitude", "place"]) {
      expect(p).toHaveProperty(key);
    }
  });
});

describe("filterFeatures", () => {
  it("filtreaza dupa magnitudine, adancime si perioada", () => {
    const out = filterFeatures(mock.features, { minMag: 4.5, maxDepth: 200, from: "2000-01-01", to: "2026-12-31" });
    expect(out.length).toBeGreaterThan(0);
    expect(out.length).toBeLessThan(mock.features.length);
    for (const { properties: p } of out) {
      expect(p.magnitude).toBeGreaterThanOrEqual(4.5);
      expect(p.depth_km).toBeLessThanOrEqual(200);
      expect(new Date(p.event_time).getFullYear()).toBeGreaterThanOrEqual(2000);
    }
  });
  it("fara filtre intoarce tot", () => {
    expect(filterFeatures(mock.features).length).toBe(mock.features.length);
  });
});

describe("featureToAttributes", () => {
  const feature = {
    type: "Feature",
    id: "us7000abcd",
    geometry: { type: "Point", coordinates: [26.6, 45.7] },
    properties: { id: "us7000abcd", event_time: "2004-10-27T20:34:36Z", depth_km: 96, magnitude: 5.8, place: "Vrancea, Romania" },
  };

  it("converteste un feature valid", () => {
    const a = featureToAttributes(feature, 1);
    expect(a).toMatchObject({ oid: 1, id: "us7000abcd", lon: 26.6, lat: 45.7, depth_km: 96, magnitude: 5.8, source: "USGS" });
    expect(a.event_time).toBe(Date.parse("2004-10-27T20:34:36Z"));
  });
  it("accepta formatul exact din backend/src/server.js (fara lat/lon/source in properties)", () => {
    const fromApi = {
      type: "Feature",
      id: "us7000tyw8",
      geometry: { type: "Point", coordinates: [26.4453, 45.6902] },
      properties: { id: "us7000tyw8", event_time: "2026-11-18T00:48:55.603+00:00", magnitude: 5.3, depth_km: 126.154, place: "16 km ESE of Comandău, Romania" },
    };
    expect(featureToAttributes(fromApi, 7)).toMatchObject({ oid: 7, lon: 26.4453, lat: 45.6902, magnitude: 5.3, depth_km: 126.154, source: "USGS" });
  });
  it("respinge feature-uri fara coordonate", () => {
    expect(featureToAttributes({ properties: {} }, 1)).toBeNull();
  });
  it("atributele acopera exact campurile layer-ului", () => {
    expect(Object.keys(featureToAttributes(feature, 1)).sort())
      .toEqual(EARTHQUAKE_FIELDS.map((f) => f.name).sort());
  });
  it("tot mock-ul se converteste", () => {
    const converted = mock.features.map((f, i) => featureToAttributes(f, i + 1)).filter(Boolean);
    expect(converted.length).toBe(mock.features.length);
  });
});
