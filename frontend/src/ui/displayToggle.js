import { createPointsRenderer, createHeatmapRenderer } from "../map/renderers.js";

export const DISPLAY_MODES = {
  points: { label: "Puncte", renderer: createPointsRenderer, popups: true },
  heatmap: { label: "Heatmap", renderer: createHeatmapRenderer, popups: false },
};

/**
 * T18: comutare intre puncte si heatmap pe acelasi layer.
 * Filtrele si TimeSlider-ul raman active, pentru ca se schimba doar renderer-ul.
 * @param {HTMLElement} container  #display-slot
 * @param {import("@arcgis/core/layers/FeatureLayer.js").default} layer
 * @param {import("@arcgis/core/views/MapView.js").default} view
 */
export function mountDisplayToggle(container, layer, view) {
  container.innerHTML = `
    <h2>Afișare</h2>
    <div class="segmented" role="radiogroup" aria-label="Mod de afișare">
      ${Object.entries(DISPLAY_MODES).map(([key, m], i) => `
        <label><input type="radio" name="display-mode" value="${key}" ${i === 0 ? "checked" : ""} />
        <span>${m.label}</span></label>`).join("")}
    </div>`;

  function setMode(key) {
    const mode = DISPLAY_MODES[key];
    if (!mode) return;
    layer.renderer = mode.renderer();
    layer.popupEnabled = mode.popups;
    if (!mode.popups) view.closePopup?.();
  }

  container.addEventListener("change", (e) => {
    if (e.target.name === "display-mode") setMode(e.target.value);
  });

  return { setMode };
}
