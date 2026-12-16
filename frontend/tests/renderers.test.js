import { describe, it, expect } from "vitest";
import { createPointsRenderer, createHeatmapRenderer, HEATMAP_COLOR_STOPS } from "../src/map/renderers.js";
import { DEPTH_CLASSES } from "../src/map/symbology.js";

describe("createPointsRenderer (T9)", () => {
  it("class breaks pe adancime + marime dupa magnitudine", () => {
    const r = createPointsRenderer();
    expect(r.type).toBe("class-breaks");
    expect(r.field).toBe("depth_km");
    expect(r.classBreakInfos).toHaveLength(DEPTH_CLASSES.length);
    expect(r.visualVariables[0]).toMatchObject({ type: "size", field: "magnitude" });
  });
});

describe("createHeatmapRenderer (T18)", () => {
  it("este heatmap cu densitate valida", () => {
    const r = createHeatmapRenderer();
    expect(r.type).toBe("heatmap");
    expect(r.maxDensity).toBeGreaterThan(r.minDensity);
    expect(r.radius).toBeGreaterThan(0);
  });
  it("color stops crescatoare intre 0 si 1, primul transparent", () => {
    const ratios = HEATMAP_COLOR_STOPS.map((s) => s.ratio);
    expect(ratios[0]).toBe(0);
    expect(ratios.at(-1)).toBe(1);
    expect([...ratios].sort((a, b) => a - b)).toEqual(ratios);
    expect(HEATMAP_COLOR_STOPS[0].color[3]).toBe(0);
  });
  it("creeaza obiecte noi la fiecare apel (layer-ul nu partajeaza renderer-ul)", () => {
    expect(createHeatmapRenderer()).not.toBe(createHeatmapRenderer());
  });
});
