import "@arcgis/core/assets/esri/themes/light/main.css";
import "./styles/main.css";
import { config } from "./config.js";
import { createMapView } from "./map/mapView.js";
import { createEarthquakeLayer, replaceEarthquakes } from "./map/earthquakeLayer.js";
import { fetchEarthquakes } from "./api/earthquakes.js";
import { mountLegend } from "./ui/legend.js";
import { mountFiltersPanel } from "./ui/filtersPanel.js";
import { mountTimeSlider } from "./ui/timeSlider.js";
import { mountDisplayToggle } from "./ui/displayToggle.js";
import { mountRadiusPanel } from "./ui/radiusPanel.js";
import { mountAuthSlot } from "./ui/authSlot.js";
import { openAuthDialog } from "./ui/authDialog.js";
import { mountTabs } from "./ui/tabs.js";
import { mountLocationsPanel } from "./ui/locationsPanel.js";
import { mountNotificationSettingsPanel } from "./ui/notificationSettingsPanel.js";
import { logout } from "./api/auth.js";
import { setUnauthorizedHandler } from "./api/client.js";

mountAuthSlot(document.getElementById("auth-slot"));
setUnauthorizedHandler(() => {
  logout().catch(console.error);
  openAuthDialog({ message: "Sesiunea a expirat. Intră din nou în cont." });
});

const status = document.getElementById("data-status");
function setStatus(text, isError = false) {
  status.textContent = text;
  status.classList.toggle("error", isError);
}

const { map, view } = createMapView("viewDiv");
const layer = createEarthquakeLayer({ type: "FeatureCollection", features: [] });
map.add(layer);

/** Functii apelate dupa fiecare incarcare reusita: (fc, filters) => void. */
const dataListeners = [];
export function onEarthquakesLoaded(listener) {
  dataListeners.push(listener);
}

const pointPickers = [];

let pending = null;
/** Incarca cutremurele cu filtrele date si inlocuieste datele din layer. */
async function loadEarthquakes(filters = {}) {
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  setStatus("Se încarcă cutremurele…");
  try {
    const fc = await fetchEarthquakes(filters, { signal: controller.signal });
    if (controller.signal.aborted) return;
    await replaceEarthquakes(layer, fc);
    const count = fc.features.length;
    const source = config.useMocks ? " (date mock)" : "";
    setStatus(count ? `${count} cutremure afișate${source}.` : "Nu există cutremure pentru filtrele alese.");
    dataListeners.forEach((fn) => fn(fc, filters));
  } catch (err) {
    if (err.name === "AbortError") return;
    console.error(err);
    setStatus("Datele nu pot fi încărcate acum.", true);
  } finally {
    if (pending === controller) pending = null;
  }
}

view.when(async () => {
  await layer.load();
  mountDisplayToggle(document.getElementById("display-slot"), layer, view);
  mountLegend(document.getElementById("legend-slot"), view, layer);
  mountFiltersPanel(document.getElementById("filters-slot"), loadEarthquakes);
  pointPickers.push(mountRadiusPanel(document.getElementById("radius-slot"), view));
  const timeSlider = mountTimeSlider(document.getElementById("timeslider-slot"), view, layer);
  onEarthquakesLoaded((fc) => timeSlider.update(fc));
  await loadEarthquakes();
}, (err) => {
  console.error(err);
  setStatus("Harta nu a putut fi încărcată.", true);
});

// Panoul lateral pliabil pe ecrane mici
const panel = document.getElementById("side-panel");
const toggle = document.getElementById("toggle-panel");
function setPanelOpen(open) {
  panel.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
}
toggle.addEventListener("click", () => setPanelOpen(!panel.classList.contains("open")));

const locationsPanel = mountLocationsPanel(document.getElementById("locations-slot"), view, { setPanelOpen });
pointPickers.push(locationsPanel);
mountNotificationSettingsPanel(document.getElementById("settings-slot"));
mountTabs((current) => {
  pointPickers.forEach((p) => p.cancelPicking());
  locationsPanel.setActive(current === "locatii");
});
document.querySelector(".topbar").addEventListener("click", (e) => {
  if (e.target.closest("a")) setPanelOpen(true);
});
