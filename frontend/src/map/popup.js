import PopupTemplate from "@arcgis/core/PopupTemplate.js";
import { popupTitle, popupContent } from "./symbology.js";

/** T9: popup cu detaliile cutremurului (F6). */
export function createEarthquakePopupTemplate() {
  return new PopupTemplate({
    outFields: ["*"],
    title: ({ graphic }) => popupTitle(graphic.attributes),
    content: ({ graphic }) => popupContent(graphic.attributes),
  });
}
