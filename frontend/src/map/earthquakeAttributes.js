// Functii pure (fara ArcGIS) pentru conversia GeoJSON -> atributele layer-ului de cutremure.

/** Campurile layer-ului, aliniate cu tabelul earthquakes (backend/sql/01_tabele.sql). */
export const EARTHQUAKE_FIELDS = [
  { name: "oid", type: "oid", alias: "OID" },
  { name: "id", type: "string", alias: "ID USGS" },
  { name: "event_time", type: "date", alias: "Data și ora" },
  { name: "lat", type: "double", alias: "Latitudine" },
  { name: "lon", type: "double", alias: "Longitudine" },
  { name: "depth_km", type: "double", alias: "Adâncime (km)" },
  { name: "magnitude", type: "double", alias: "Magnitudine" },
  { name: "place", type: "string", alias: "Locație" },
  { name: "source", type: "string", alias: "Sursă" },
];

/**
 * Transforma un Feature GeoJSON in atributele layer-ului.
 * Intoarce null pentru feature-uri fara coordonate valide.
 */
export function featureToAttributes(feature, oid) {
  const coords = feature?.geometry?.coordinates;
  const p = feature?.properties ?? {};
  const lon = Number(coords?.[0] ?? p.lon);
  const lat = Number(coords?.[1] ?? p.lat);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;

  const time = p.event_time ? new Date(p.event_time).getTime() : null;
  const toNum = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    oid,
    id: String(p.id ?? feature.id ?? ""),
    event_time: Number.isFinite(time) ? time : null,
    lat,
    lon,
    depth_km: toNum(p.depth_km),
    magnitude: toNum(p.magnitude),
    place: p.place ?? null,
    source: p.source ?? "USGS",
  };
}
