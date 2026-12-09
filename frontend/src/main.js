import "@arcgis/core/assets/esri/themes/light/main.css";
import "./styles/main.css";
import { createMapView } from "./map/mapView.js";

const { view } = createMapView("viewDiv");

const status = document.getElementById("data-status");
view.when(
  () => { status.textContent = "Harta este gata."; },
  (err) => {
    console.error(err);
    status.textContent = "Harta nu a putut fi încărcată.";
    status.classList.add("error");
  },
);

// Panoul lateral pliabil pe ecrane mici
const panel = document.getElementById("side-panel");
const toggle = document.getElementById("toggle-panel");
toggle.addEventListener("click", () => {
  const open = panel.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
