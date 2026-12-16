import "@arcgis/map-components/components/arcgis-time-bar";
import "@arcgis/map-components/components/arcgis-time-bar-slider";
import TimeExtent from "@arcgis/core/time/TimeExtent.js";
import TimeInterval from "@arcgis/core/time/TimeInterval.js";
import * as reactiveUtils from "@arcgis/core/core/reactiveUtils.js";
import { computeFullTimeExtent, formatYearRange } from "../map/timeRange.js";

/**
 * T10: TimeSlider pentru evolutia in timp (F2), cu componenta arcgis-time-bar
 * (widget-ul TimeSlider si componenta arcgis-time-slider sunt deprecated in 5.x).
 * Bara seteaza view.timeExtent; layer-ul are timeInfo pe event_time, deci se filtreaza singur.
 *
 * @param {HTMLElement} container  #timeslider-slot
 * @param {import("@arcgis/core/views/MapView.js").default} view
 * @param {import("@arcgis/core/layers/FeatureLayer.js").default} layer
 * @returns {{ update(fc: GeoJSON.FeatureCollection): void }}
 */
export function mountTimeSlider(container, view, layer) {
  container.innerHTML = `
    <div class="timebar-info">
      <strong>Explorare în timp</strong>
      <span data-role="range"></span>
      <span data-role="count" class="muted"></span>
    </div>`;
  const rangeEl = container.querySelector('[data-role="range"]');
  const countEl = container.querySelector('[data-role="count"]');

  const timeBar = document.createElement("arcgis-time-bar");
  timeBar.view = view;
  timeBar.mode = "time-window";
  timeBar.loop = true;
  timeBar.playRate = 1500;
  timeBar.label = "Interval de timp";
  timeBar.format = "date";
  timeBar.showPlay = true;
  timeBar.showPrevious = true;
  timeBar.showNext = true;
  timeBar.showTimeExtent = true;
  // slider-ul cu manere pentru inceputul si sfarsitul intervalului
  const slider = document.createElement("arcgis-time-bar-slider");
  slider.slot = "time-extent";
  slider.showMin = true;
  slider.showMax = true;
  slider.showTicks = true;
  timeBar.append(slider);
  container.append(timeBar);

  let countRequest = 0;
  async function refreshCount(extent) {
    rangeEl.textContent = extent ? formatYearRange(extent.start, extent.end) : "";
    const id = ++countRequest;
    try {
      const n = await layer.queryFeatureCount({ where: "1=1", timeExtent: extent ?? undefined });
      if (id === countRequest) countEl.textContent = `${n} cutremure în interval`;
    } catch (err) {
      if (id === countRequest) countEl.textContent = "";
      console.error(err);
    }
  }

  reactiveUtils.watch(() => view.timeExtent, (extent) => refreshCount(extent));

  return {
    /** Recalculeaza intervalul complet dupa fiecare incarcare de date (ex. alte filtre). */
    update(fc) {
      const full = computeFullTimeExtent(fc?.features);
      if (!full) {
        timeBar.disabled = true;
        view.timeExtent = null;
        rangeEl.textContent = "";
        countEl.textContent = "Nu există date pentru intervalul de timp.";
        return;
      }
      const fullExtent = new TimeExtent(full);
      timeBar.disabled = false;
      timeBar.fullTimeExtent = fullExtent;
      timeBar.stops = { interval: new TimeInterval({ value: 1, unit: "years" }) };
      // la date noi pornim de la intervalul complet (toate cutremurele vizibile)
      timeBar.timeExtent = fullExtent;
      view.timeExtent = fullExtent;
      refreshCount(fullExtent);
    },
  };
}
