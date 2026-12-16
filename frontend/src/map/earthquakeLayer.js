import FeatureLayer from "@arcgis/core/layers/FeatureLayer.js";
import Graphic from "@arcgis/core/Graphic.js";
import Point from "@arcgis/core/geometry/Point.js";
import { EARTHQUAKE_FIELDS, featureToAttributes } from "./earthquakeAttributes.js";
import { createPointsRenderer } from "./renderers.js";
import { createEarthquakePopupTemplate } from "./popup.js";

/** GeoJSON FeatureCollection -> Graphic[] pentru sursa FeatureLayer-ului. */
export function featureCollectionToGraphics(fc) {
  const graphics = [];
  (fc?.features ?? []).forEach((feature) => {
    const attributes = featureToAttributes(feature, graphics.length + 1);
    if (!attributes) return;
    graphics.push(new Graphic({
      geometry: new Point({ longitude: attributes.lon, latitude: attributes.lat }),
      attributes,
    }));
  });
  return graphics;
}

/**
 * T8: FeatureLayer client-side cu cutremurele (R2: FeatureLayer, nu GraphicsLayer).
 * @param {GeoJSON.FeatureCollection} [fc]
 */
export function createEarthquakeLayer(fc) {
  return new FeatureLayer({
    id: "earthquakes",
    title: "Cutremure",
    source: featureCollectionToGraphics(fc),
    fields: EARTHQUAKE_FIELDS,
    objectIdField: "oid",
    geometryType: "point",
    spatialReference: { wkid: 4326 },
    renderer: createPointsRenderer(),
    popupTemplate: createEarthquakePopupTemplate(),
    outFields: ["*"],
  });
}

