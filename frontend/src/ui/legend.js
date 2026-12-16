import "@arcgis/map-components/components/arcgis-legend";

/**
 * T9: legenda (componenta arcgis-legend; widget-ul Legend e deprecated in 5.2).
 * @param {HTMLElement} container  #legend-slot
 * @param {import("@arcgis/core/views/MapView.js").default} view
 * @param {import("@arcgis/core/layers/FeatureLayer.js").default} layer
 */
export function mountLegend(container, view, layer) {
  container.innerHTML = '<h2>Legendă</h2>';
  const legend = document.createElement("arcgis-legend");
  legend.view = view;
  legend.layerInfos = [{ layer, title: "Cutremure" }];
  legend.legendStyle = "classic";
  legend.basemapLegendVisible = false;
  container.append(legend);
  return legend;
}
