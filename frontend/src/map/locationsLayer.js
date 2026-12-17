import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import Graphic from "@arcgis/core/Graphic.js";
import Circle from "@arcgis/core/geometry/Circle.js";
import Point from "@arcgis/core/geometry/Point.js";
import { describeLocation } from "../ui/locationForm.js";

const BLUE = [29, 78, 216];
const marker = (extra) => ({ type: "simple-marker", style: "diamond", size: 14, color: BLUE, outline: { color: "white", width: 2 }, ...extra });

function popupBody({ graphic }) {
  const div = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = graphic.attributes.name;
  div.append(name, document.createElement("br"), graphic.attributes.description);
  return div;
}

export function createLocationsLayer(view) {
  const draftLayer = new GraphicsLayer({ id: "location-draft", listMode: "hide" });
  const markers = new GraphicsLayer({ id: "monitored-locations", title: "Locațiile mele" });
  view.map.addMany([draftLayer, markers]);

  function showLocations(locations) {
    markers.removeAll();
    markers.addMany(locations.map((l) => new Graphic({
      geometry: new Point({ longitude: l.lon, latitude: l.lat }),
      symbol: marker(),
      attributes: { id: l.id, name: l.name, description: describeLocation(l) },
      popupTemplate: { title: "Locație monitorizată", content: popupBody },
    })));
  }

  function showDraft({ lat, lon, radius_km }) {
    draftLayer.removeAll();
    const center = new Point({ longitude: lon, latitude: lat });
    let target = { target: center, zoom: Math.max(view.zoom, 8) };
    if (radius_km) {
      const circle = new Circle({ center, radius: radius_km, radiusUnit: "kilometers", geodesic: true });
      draftLayer.add(new Graphic({
        geometry: circle,
        symbol: { type: "simple-fill", color: [...BLUE, 0.06], outline: { color: BLUE, width: 2, style: "dash" } },
      }));
      target = circle.extent.clone().expand(1.3);
    }
    draftLayer.add(new Graphic({ geometry: center, symbol: marker({ style: "cross", outline: { color: BLUE, width: 2.5 } }) }));
    return target;
  }

  return {
    showLocations,
    showDraft,
    clearDraft: () => draftLayer.removeAll(),
    setDraftVisible: (visible) => { draftLayer.visible = visible; },
  };
}
