import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import Graphic from "@arcgis/core/Graphic.js";
import Circle from "@arcgis/core/geometry/Circle.js";
import Point from "@arcgis/core/geometry/Point.js";
import PopupTemplate from "@arcgis/core/PopupTemplate.js";
import { featureToAttributes } from "./earthquakeAttributes.js";
import { popupTitle, popupContent, formatNumber, sizeForMagnitude } from "./symbology.js";

const ACCENT = [180, 35, 24];

const resultPopup = new PopupTemplate({
  outFields: ["*"],
  title: ({ graphic }) => popupTitle(graphic.attributes),
  content: ({ graphic }) =>
    `<p><strong>Distanță față de punctul ales: ${formatNumber(graphic.attributes.distance_km, "km", 1)}</strong></p>`
    + popupContent(graphic.attributes),
});

/**
 * T17: straturile pentru cautarea pe raza: cercul + centrul si rezultatele evidentiate.
 * @param {import("@arcgis/core/views/MapView.js").default} view
 */
export function createRadiusSearchLayers(view) {
  const circleLayer = new GraphicsLayer({ id: "radius-circle", title: "Rază de căutare", listMode: "hide" });
  const resultsLayer = new GraphicsLayer({ id: "radius-results", title: "Rezultate căutare pe rază", listMode: "hide" });
  view.map.addMany([circleLayer, resultsLayer]);

  function showCenter(lon, lat) {
    circleLayer.removeAll();
    circleLayer.add(new Graphic({
      geometry: new Point({ longitude: lon, latitude: lat }),
      symbol: { type: "simple-marker", style: "cross", size: 14, color: ACCENT, outline: { color: ACCENT, width: 2.5 } },
    }));
  }

  /** Deseneaza cercul geodezic si centrul; intoarce cercul (pentru zoom). */
  function showCircle(lon, lat, radiusKm) {
    const circle = new Circle({
      center: new Point({ longitude: lon, latitude: lat }),
      radius: radiusKm,
      radiusUnit: "kilometers",
      geodesic: true,
    });
    showCenter(lon, lat);
    circleLayer.add(new Graphic({
      geometry: circle,
      symbol: {
        type: "simple-fill",
        color: [...ACCENT, 0.06],
        outline: { color: ACCENT, width: 2, style: "dash" },
      },
    }), 0);
    return circle;
  }

  /** Rezultatele ca inele peste punctele normale (marimea urmeaza magnitudinea). */
  function showResults(fc) {
    resultsLayer.removeAll();
    const graphics = [];
    (fc?.features ?? []).forEach((f) => {
      const attrs = featureToAttributes(f, graphics.length + 1);
      if (!attrs) return;
      attrs.distance_km = f.properties?.distance_km ?? null;
      graphics.push(new Graphic({
        geometry: new Point({ longitude: attrs.lon, latitude: attrs.lat }),
        attributes: attrs,
        popupTemplate: resultPopup,
        symbol: {
          type: "simple-marker",
          size: sizeForMagnitude(attrs.magnitude) + 6,
          color: [0, 0, 0, 0],
          outline: { color: [20, 20, 20, 0.9], width: 2 },
        },
      }));
    });
    resultsLayer.addMany(graphics);
    return graphics;
  }

  function clear() {
    circleLayer.removeAll();
    resultsLayer.removeAll();
  }

  return { showCenter, showCircle, showResults, clear, resultsLayer };
}
