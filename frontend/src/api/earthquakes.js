import { config } from "../config.js";

/**
 * Contract (Documentatie > Structurarea interfetelor aplicatiilor):
 *   GET /api/earthquakes?from&to&minMag&maxMag&maxDepth  ->  GeoJSON FeatureCollection
 *
 * Presupunere (de confirmat cu Ana, T6): fiecare Feature are geometrie Point [lon, lat]
 * si in `properties` coloanele din backend/sql/01_tabele.sql:
 *   id (id USGS), event_time (ISO 8601), lat, lon, depth_km, magnitude, place, source
 */

const PARAMS = ["from", "to", "minMag", "maxMag", "maxDepth"];

/** Construieste query string-ul din filtre, ignorand valorile goale. */
export function buildEarthquakesQuery(filters = {}) {
  const params = new URLSearchParams();
  for (const key of PARAMS) {
    const value = filters[key];
    if (value === undefined || value === null || value === "") continue;
    params.set(key, value instanceof Date ? value.toISOString() : String(value));
  }
  return params.toString();
}

/** Aplica filtrele local, cum le-ar aplica serverul. Folosit doar de mock. */
export function filterFeatures(features, filters = {}) {
  const from = filters.from ? new Date(filters.from).getTime() : -Infinity;
  const to = filters.to ? new Date(filters.to).getTime() : Infinity;
  const num = (v, fallback) => (v === undefined || v === null || v === "" ? fallback : Number(v));
  const minMag = num(filters.minMag, -Infinity);
  const maxMag = num(filters.maxMag, Infinity);
  const maxDepth = num(filters.maxDepth, Infinity);

  return features.filter(({ properties: p }) => {
    const t = new Date(p.event_time).getTime();
    return t >= from && t <= to
      && (p.magnitude ?? -Infinity) >= minMag && (p.magnitude ?? -Infinity) <= maxMag
      && (p.depth_km ?? 0) <= maxDepth;
  });
}

async function fetchFromMock(filters) {
  // TODO(mock): inlocuieste cand e gata T6 (Ana) - GET /api/earthquakes in Express.
  // Snapshot exportat din tabelul earthquakes din Supabase (839 de cutremure, 1990-2026).
  const { default: raw } = await import("../mocks/earthquakes.geojson?raw");
  const data = JSON.parse(raw);
  return { ...data, features: filterFeatures(data.features, filters) };
}

async function fetchFromApi(filters, signal) {
  const qs = buildEarthquakesQuery(filters);
  const url = `${config.apiBaseUrl}/api/earthquakes${qs ? `?${qs}` : ""}`;
  const res = await fetch(url, { signal, headers: { Accept: "application/geo+json, application/json" } });
  if (!res.ok) {
    throw new Error(`GET /api/earthquakes a raspuns cu ${res.status}`);
  }
  const data = await res.json();
  if (data?.type !== "FeatureCollection" || !Array.isArray(data.features)) {
    throw new Error("Raspunsul de la /api/earthquakes nu este un GeoJSON FeatureCollection");
  }
  return data;
}

/**
 * Incarca cutremurele filtrate.
 * @param {{from?:string|Date,to?:string|Date,minMag?:number,maxMag?:number,maxDepth?:number}} [filters]
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<GeoJSON.FeatureCollection>}
 */
export function fetchEarthquakes(filters = {}, { signal } = {}) {
  return config.useMocks ? fetchFromMock(filters) : fetchFromApi(filters, signal);
}
