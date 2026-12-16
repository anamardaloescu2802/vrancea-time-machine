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
