import { validateNearParams, fetchEarthquakesNear, NEAR_LIMITS } from "../api/nearby.js";
import { createRadiusSearchLayers } from "../map/radiusSearch.js";
import { formatEventTime, formatNumber } from "../map/symbology.js";

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

const LIST_SIZE = 10;

/**
 * T17: alegerea punctului si a razei, cercul pe harta si rezultatele (F8, diagrama de activitati 1).
 * @param {HTMLElement} container  #radius-slot
 * @param {import("@arcgis/core/views/MapView.js").default} view
 */
export function mountRadiusPanel(container, view) {
  container.innerHTML = `
    <h2>Căutare pe rază</h2>
    <form class="radius" novalidate>
      <div class="radius-point">
        <button class="btn" type="button" data-role="pick" aria-pressed="false">📍 Alege punct pe hartă</button>
        <small class="muted" data-role="hint" hidden>Dă click pe hartă pentru a alege punctul.</small>
      </div>
      <div class="filters-grid">
        <label class="field"><span>Latitudine</span><input name="lat" type="number" step="0.0001" inputmode="decimal" /></label>
        <label class="field"><span>Longitudine</span><input name="lon" type="number" step="0.0001" inputmode="decimal" /></label>
        <label class="field"><span>Rază (km)</span>
          <input name="radius" type="number" value="50" min="${NEAR_LIMITS.radiusKm.min}" max="${NEAR_LIMITS.radiusKm.max}" step="1" inputmode="decimal" /></label>
        <label class="field"><span>Magnitudine min.</span>
          <input name="minMag" type="number" min="0" max="10" step="0.1" inputmode="decimal" /></label>
      </div>
      <small class="field-error" data-role="error" role="alert"></small>
      <div class="actions">
        <button class="btn primary" type="submit">Caută</button>
        <button class="btn" type="button" data-role="clear">Șterge</button>
      </div>
      <div class="radius-results" data-role="results" aria-live="polite"></div>
    </form>`;

  const form = container.querySelector("form");
  const pickBtn = form.querySelector('[data-role="pick"]');
  const hint = form.querySelector('[data-role="hint"]');
  const errorEl = form.querySelector('[data-role="error"]');
  const resultsEl = form.querySelector('[data-role="results"]');
  const submitBtn = form.querySelector('button[type="submit"]');
  const layers = createRadiusSearchLayers(view);

  let picking = false;
  let pending = null;
  let lastGraphics = [];

  function setPicking(on) {
    picking = on;
    pickBtn.setAttribute("aria-pressed", String(on));
    pickBtn.classList.toggle("active", on);
    hint.hidden = !on;
    view.container.style.cursor = on ? "crosshair" : "";
  }

  pickBtn.addEventListener("click", () => setPicking(!picking));

  view.on("click", (event) => {
    if (!picking) return;
    event.stopPropagation(); // nu deschidem popup-ul cand alegem punctul
    const { longitude, latitude } = event.mapPoint;
    form.elements.lat.value = latitude.toFixed(4);
    form.elements.lon.value = longitude.toFixed(4);
    layers.showCenter(longitude, latitude);
    setPicking(false);
    search();
  });

  function renderResults(fc, params) {
    const features = fc.features;
    if (!features.length) {
      resultsEl.innerHTML = `<p class="muted">Nu există cutremure în raza aleasă.</p>`;
      return;
    }
    const items = features.slice(0, LIST_SIZE).map((f, i) => {
      const p = f.properties;
      return `<li><button type="button" class="result" data-index="${i}">
        <strong>M ${formatNumber(p.magnitude, "", 1)}</strong> · ${formatNumber(p.distance_km, "km", 1)}
        <span class="muted">${escapeHtml(p.place || "")}<br>${escapeHtml(formatEventTime(p.event_time))}</span>
      </button></li>`;
    }).join("");
    const more = features.length > LIST_SIZE ? `<p class="muted">Cele mai apropiate ${LIST_SIZE} din ${features.length}.</p>` : "";
    resultsEl.innerHTML = `
      <p><strong>${features.length}</strong> cutremure în raza de ${formatNumber(params.radius, "km", 0)}${params.minMag !== undefined ? `, M ≥ ${formatNumber(params.minMag, "", 1)}` : ""}.</p>
      <ol class="result-list">${items}</ol>${more}`;
  }

  async function search() {
    const { params, errors } = validateNearParams(Object.fromEntries(new FormData(form)));
    errorEl.textContent = Object.values(errors)[0] ?? "";
    if (!params) return;

    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    submitBtn.disabled = true;
    resultsEl.innerHTML = '<p class="muted">Se caută…</p>';
    const circle = layers.showCircle(params.lon, params.lat, params.radius);
    layers.showResults(null);
    view.goTo(circle.extent.clone().expand(1.3)).catch(() => {});
    try {
      const fc = await fetchEarthquakesNear(params, { signal: controller.signal });
      if (controller.signal.aborted) return;
      lastGraphics = layers.showResults(fc);
      renderResults(fc, params);
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error(err);
      resultsEl.innerHTML = "";
      errorEl.textContent = err.status === 400 ? `Parametri invalizi: ${err.message}` : "Datele nu pot fi încărcate acum.";
    } finally {
      if (pending === controller) {
        pending = null;
        submitBtn.disabled = false;
      }
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    search();
  });

  form.querySelector('[data-role="clear"]').addEventListener("click", () => {
    pending?.abort();
    setPicking(false);
    layers.clear();
    lastGraphics = [];
    form.elements.lat.value = "";
    form.elements.lon.value = "";
    errorEl.textContent = "";
    resultsEl.innerHTML = "";
  });

  resultsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button.result");
    if (!btn) return;
    const graphic = lastGraphics[Number(btn.dataset.index)];
    if (!graphic) return;
    view.goTo({ target: graphic, zoom: Math.max(view.zoom, 9) })
      .then(() => view.openPopup({ features: [graphic], location: graphic.geometry }))
      .catch(() => {});
  });

  return { cancelPicking: () => setPicking(false) };
}
