import esriConfig from "@arcgis/core/config.js";
import Map from "@arcgis/core/Map.js";
import MapView from "@arcgis/core/views/MapView.js";
import { config } from "../config.js";

/**
 * T7: creeaza harta 2D (MapView) cu basemap, centrata pe Romania.
 * @param {string|HTMLElement} container
 * @returns {{ map: Map, view: MapView }}
 */
export function createMapView(container) {
  if (config.arcgisApiKey) {
    esriConfig.apiKey = config.arcgisApiKey;
  }

  const map = new Map({ basemap: config.basemap });

  const view = new MapView({
    container,
    map,
    center: config.initialCenter,
    zoom: config.initialZoom,
    constraints: { minZoom: 4, snapToZoom: false },
    popup: { dockEnabled: false },
  });

  return { map, view };
}
