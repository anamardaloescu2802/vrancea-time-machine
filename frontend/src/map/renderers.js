import { DEPTH_CLASSES, UNKNOWN_DEPTH, MAGNITUDE_SIZE_STOPS } from "./symbology.js";

const OUTLINE = { color: [51, 51, 51, 0.7], width: 0.5 };

function marker(color) {
  return { type: "simple-marker", style: "circle", color, outline: OUTLINE };
}

/**
 * T9: culoare dupa adancime (class breaks pe depth_km) si marime dupa magnitudine
 * (size visual variable), conform documentatiei (Tehnologii > Simbolizare).
 */
export function createPointsRenderer() {
  return {
    type: "class-breaks",
    field: "depth_km",
    legendOptions: { title: "Adâncime" },
    defaultSymbol: marker(UNKNOWN_DEPTH.color),
    defaultLabel: UNKNOWN_DEPTH.label,
    classBreakInfos: DEPTH_CLASSES.map((c) => ({
      minValue: c.min,
      maxValue: c.max,
      label: c.label,
      symbol: marker(c.color),
    })),
    visualVariables: [
      {
        type: "size",
        field: "magnitude",
        legendOptions: { title: "Magnitudine" },
        stops: MAGNITUDE_SIZE_STOPS.map(({ value, size, label }) => ({ value, size, label })),
      },
    ],
  };
}

/** T18: rampa de culori a heatmap-ului (transparent -> galben -> portocaliu -> rosu). */
export const HEATMAP_COLOR_STOPS = [
  { ratio: 0, color: [255, 210, 77, 0] },
  { ratio: 0.08, color: [255, 210, 77, 0.55] },
  { ratio: 0.3, color: [255, 160, 40, 0.75] },
  { ratio: 0.6, color: [255, 120, 26, 0.85] },
  { ratio: 0.85, color: [224, 25, 27, 0.9] },
  { ratio: 1, color: [140, 10, 20, 0.95] },
];

/**
 * T18: heatmap cu frecventa cutremurelor (F3), pe acelasi FeatureLayer.
 * Densitatea e calculata pe ecran (fara referenceScale), deci se adapteaza la zoom.
 */
export function createHeatmapRenderer() {
  return {
    type: "heatmap",
    colorStops: HEATMAP_COLOR_STOPS,
    radius: 16,
    minDensity: 0,
    maxDensity: 0.04,
    legendOptions: { minLabel: "Puține cutremure", maxLabel: "Multe cutremure" },
  };
}
