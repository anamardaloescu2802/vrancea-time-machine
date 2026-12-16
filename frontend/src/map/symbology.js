// T9: reguli de simbolizare si formatare, fara ArcGIS (testabile cu Vitest).
// Pragurile si culorile de adancime sunt aceleasi ca in prototipul 3D (frontend/scene3d.html),
// ca legendele 2D si 3D sa fie consecvente.

export const DEPTH_CLASSES = [
  { min: 0, max: 30, label: "sub 30 km (superficial)", kind: "superficial", color: "#ffd24d" },
  { min: 30, max: 100, label: "30–100 km (intermediar)", kind: "intermediar", color: "#ff8c1a" },
  { min: 100, max: 1000, label: "peste 100 km (adânc)", kind: "adânc", color: "#e0191b" },
];

export const UNKNOWN_DEPTH = { label: "adâncime necunoscută", color: "#9aa5b1" };

/** Marimea punctului (px) dupa magnitudine; interpolare liniara intre stopuri. */
export const MAGNITUDE_SIZE_STOPS = [
  { value: 2.5, size: 5, label: "2.5" },
  { value: 4, size: 12, label: "4" },
  { value: 5.5, size: 22, label: "5.5" },
  { value: 7, size: 34, label: "7+" },
];

/** Clasa de adancime pentru o valoare in km (null daca lipseste). */
export function depthClassFor(depthKm) {
  if (depthKm === null || depthKm === undefined || !Number.isFinite(Number(depthKm))) return null;
  const d = Math.max(0, Number(depthKm));
  return DEPTH_CLASSES.find((c) => d >= c.min && d < c.max) ?? DEPTH_CLASSES[DEPTH_CLASSES.length - 1];
}

/** Marimea in px pentru o magnitudine, cum o calculeaza size visual variable-ul. */
export function sizeForMagnitude(magnitude) {
  const stops = MAGNITUDE_SIZE_STOPS;
  const m = Number(magnitude);
  if (!Number.isFinite(m) || m <= stops[0].value) return stops[0].size;
  for (let i = 1; i < stops.length; i++) {
    if (m <= stops[i].value) {
      const a = stops[i - 1];
      const b = stops[i];
      return a.size + ((m - a.value) / (b.value - a.value)) * (b.size - a.size);
    }
  }
  return stops[stops.length - 1].size;
}

const dateFormatter = new Intl.DateTimeFormat("ro-RO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Bucharest",
});

/** Data evenimentului in ora Romaniei (accepta epoch ms sau ISO). */
export function formatEventTime(value) {
  if (value === null || value === undefined || value === "") return "necunoscută";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "necunoscută" : dateFormatter.format(date);
}

export function formatNumber(value, unit = "", digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "–";
  const text = Number(value).toLocaleString("ro-RO", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return unit ? `${text} ${unit}` : text;
}

export function usgsEventUrl(id) {
  return id ? `https://earthquake.usgs.gov/earthquakes/eventpage/${encodeURIComponent(id)}` : null;
}

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

/** Titlul popup-ului: „M 5.3 · 16 km ESE of Comandău, Romania”. */
export function popupTitle(attrs = {}) {
  const mag = formatNumber(attrs.magnitude, "", 1);
  return `M ${mag} · ${attrs.place || "Locație necunoscută"}`;
}

/** Continutul HTML al popup-ului (textele venite din date sunt escapate). */
export function popupContent(attrs = {}) {
  const depthClass = depthClassFor(attrs.depth_km);
  const rows = [
    ["Data și ora", formatEventTime(attrs.event_time)],
    ["Magnitudine", formatNumber(attrs.magnitude, "", 1)],
    ["Adâncime", `${formatNumber(attrs.depth_km, "km", 1)}${depthClass ? ` (${depthClass.kind})` : ""}`],
    ["Coordonate", `${formatNumber(attrs.lat, "", 3)}° N, ${formatNumber(attrs.lon, "", 3)}° E`],
  ];
  const url = usgsEventUrl(attrs.id);
  return [
    '<table class="eq-popup">',
    ...rows.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`),
    "</table>",
    url ? `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener">Detalii pe USGS (${escapeHtml(attrs.id)})</a></p>` : "",
  ].join("");
}
