import "@arcgis/core/assets/esri/themes/light/main.css";
import "./styles/main.css";
import { config } from "./config.js";
import { createMapView } from "./map/mapView.js";
import { createEarthquakeLayer } from "./map/earthquakeLayer.js";
import { fetchEarthquakes } from "./api/earthquakes.js";
import { mountLegend } from "./ui/legend.js";

const status = document.getElementById("data-status");
function setStatus(text, isError = false) {
  status.textContent = text;
  status.classList.toggle("error", isError);
}

const { map, view } = createMapView("viewDiv");

async function loadEarthquakes() {
  setStatus("Se încarcă cutremurele…");
  try {
    const fc = await fetchEarthquakes();
    const layer = createEarthquakeLayer(fc);
    map.add(layer);
    await layer.load();
    mountLegend(document.getElementById("legend-slot"), view, layer);
    const count = fc.features.length;
    const source = config.useMocks ? " (date mock)" : "";
    setStatus(count ? `${count} cutremure afișate${source}.` : "Nu există cutremure pentru filtrele alese.");
    return layer;
  } catch (err) {
    console.error(err);
    setStatus("Datele nu pot fi încărcate acum.", true);
    return null;
  }
}

view.when(loadEarthquakes, (err) => {
  console.error(err);
  setStatus("Harta nu a putut fi încărcată.", true);
});

// Panoul lateral pliabil pe ecrane mici
const panel = document.getElementById("side-panel");
const toggle = document.getElementById("toggle-panel");
toggle.addEventListener("click", () => {
  const open = panel.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
