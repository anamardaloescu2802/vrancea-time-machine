import { describe, it, expect } from "vitest";
import {
  DEPTH_CLASSES, depthClassFor, sizeForMagnitude, formatEventTime, formatNumber,
  usgsEventUrl, popupTitle, popupContent,
} from "../src/map/symbology.js";

describe("depthClassFor", () => {
  it("imparte adancimea in cele 3 clase din 3D", () => {
    expect(depthClassFor(10).color).toBe("#ffd24d");
    expect(depthClassFor(30).color).toBe("#ff8c1a");
    expect(depthClassFor(99.9).color).toBe("#ff8c1a");
    expect(depthClassFor(100).color).toBe("#e0191b");
    expect(depthClassFor(5000).color).toBe("#e0191b");
  });
  it("trateaza adancimi lipsa sau negative", () => {
    expect(depthClassFor(null)).toBeNull();
    expect(depthClassFor(undefined)).toBeNull();
    expect(depthClassFor(-1).color).toBe("#ffd24d");
  });
  it("clasele sunt contigue", () => {
    for (let i = 1; i < DEPTH_CLASSES.length; i++) expect(DEPTH_CLASSES[i].min).toBe(DEPTH_CLASSES[i - 1].max);
  });
});

describe("sizeForMagnitude", () => {
  it("creste monoton cu magnitudinea si e limitata", () => {
    expect(sizeForMagnitude(1)).toBe(5);
    expect(sizeForMagnitude(4)).toBe(12);
    expect(sizeForMagnitude(4.75)).toBeCloseTo(17);
    expect(sizeForMagnitude(9)).toBe(34);
    expect(sizeForMagnitude(5)).toBeGreaterThan(sizeForMagnitude(4.5));
  });
  it("magnitudine lipsa -> marimea minima", () => {
    expect(sizeForMagnitude(null)).toBe(5);
  });
});

describe("formatare", () => {
  it("data in ora Romaniei", () => {
    // 1977-03-04 19:21:54 UTC = 21:21 ora Romaniei
    expect(formatEventTime("1977-03-04T19:21:54Z")).toBe("4 martie 1977 la 21:21");
    expect(formatEventTime(Date.parse("1977-03-04T19:21:54Z"))).toBe("4 martie 1977 la 21:21");
    expect(formatEventTime(null)).toBe("necunoscută");
    expect(formatEventTime("nu e data")).toBe("necunoscută");
  });
  it("numere cu virgula romaneasca", () => {
    expect(formatNumber(126.154, "km")).toBe("126,2 km");
    expect(formatNumber(null, "km")).toBe("–");
  });
  it("link USGS", () => {
    expect(usgsEventUrl("us7000tyw8")).toBe("https://earthquake.usgs.gov/earthquakes/eventpage/us7000tyw8");
    expect(usgsEventUrl("")).toBeNull();
  });
});

describe("popup", () => {
  const attrs = {
    id: "us7000tyw8", event_time: Date.parse("2026-11-18T00:48:55.603Z"), magnitude: 5.3,
    depth_km: 126.154, place: "16 km ESE of Comandău, Romania", lat: 45.6902, lon: 26.4453,
  };
  it("titlu cu magnitudine si loc", () => {
    expect(popupTitle(attrs)).toBe("M 5,3 · 16 km ESE of Comandău, Romania");
    expect(popupTitle({})).toBe("M – · Locație necunoscută");
  });
  it("continut cu data, adancime, coordonate si link USGS", () => {
    const html = popupContent(attrs);
    expect(html).toContain("18 noiembrie 2026 la 02:48");
    expect(html).toContain("126,2 km (adânc)");
    expect(html).toContain("45,690° N, 26,445° E");
    expect(html).toContain('href="https://earthquake.usgs.gov/earthquakes/eventpage/us7000tyw8"');
  });
  it("escapeaza textul din date", () => {
    const html = popupContent({ ...attrs, id: '"><img src=x onerror=alert(1)>' });
    expect(html).not.toContain("<img");
  });
});
