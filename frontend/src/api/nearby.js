import { config } from "../config.js";

/**
 * T17: client pentru GET /api/earthquakes/near (T16, Ana, backend/src/server.js).
 *   ?lat&lon&radius(km, 0..1000)&minMag&limit -> GeoJSON sortat dupa distanta,
 *   properties: { id, event_time, magnitude, depth_km, place, distance_km }
 *   400 { error } pentru parametri invalizi, 500 pentru eroare la baza de date.
 */

export const NEAR_LIMITS = { radiusKm: { min: 1, max: 1000 }, magnitude: { min: 0, max: 10 } };

const EARTH_RADIUS_KM = 6371.0088;

/** Distanta pe sfera (km) intre doua puncte [lon, lat]. */
export function haversineKm(lon1, lat1, lon2, lat2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

function toNumber(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return null;
  const n = Number(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Valideaza parametrii cautarii (aceleasi reguli ca serverul, ca utilizatorul sa vada eroarea imediat).
 * @returns {{ params: {lat:number, lon:number, radius:number, minMag?:number} | null, errors: Record<string,string> }}
 */
export function validateNearParams(values = {}) {
  const errors = {};
  const lat = toNumber(values.lat);
  const lon = toNumber(values.lon);
  const radius = toNumber(values.radius);
  const minMag = toNumber(values.minMag);

  if (lat === null || lon === null) errors.point = "Alege un punct pe hartă.";
  else if (Number.isNaN(lat) || lat < -90 || lat > 90) errors.point = "Latitudinea trebuie să fie între -90 și 90.";
  else if (Number.isNaN(lon) || lon < -180 || lon > 180) errors.point = "Longitudinea trebuie să fie între -180 și 180.";

  const { min: rMin, max: rMax } = NEAR_LIMITS.radiusKm;
  if (radius === null) errors.radius = "Introdu raza în km.";
  else if (Number.isNaN(radius) || radius < rMin || radius > rMax) errors.radius = `Raza trebuie să fie între ${rMin} și ${rMax} km.`;

  const { min: mMin, max: mMax } = NEAR_LIMITS.magnitude;
  if (minMag !== null && (Number.isNaN(minMag) || minMag < mMin || minMag > mMax)) {
    errors.minMag = `Magnitudinea trebuie să fie între ${mMin} și ${mMax}.`;
  }

  if (Object.keys(errors).length) return { params: null, errors };
  const params = { lat, lon, radius };
  if (minMag !== null) params.minMag = minMag;
  return { params, errors };
}

export function buildNearQuery({ lat, lon, radius, minMag, limit } = {}) {
  const q = new URLSearchParams({ lat: String(lat), lon: String(lon), radius: String(radius) });
  if (minMag !== undefined && minMag !== null) q.set("minMag", String(minMag));
  if (limit) q.set("limit", String(limit));
  return q.toString();
}

/** Echivalentul local al interogarii ST_DWithin (modul offline). */
export function filterNear(features, { lat, lon, radius, minMag = 0 }) {
  return features
    .map((f) => {
      const [fLon, fLat] = f.geometry.coordinates;
      const d = haversineKm(lon, lat, fLon, fLat);
      return { ...f, properties: { ...f.properties, distance_km: Math.round(d * 10) / 10 } };
    })
    .filter((f) => f.properties.distance_km <= radius && (f.properties.magnitude ?? 0) >= minMag)
    .sort((a, b) => a.properties.distance_km - b.properties.distance_km);
}

/** Eroare cu codul HTTP, ca interfata sa poata alege mesajul potrivit. */
export class NearSearchError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "NearSearchError";
    this.status = status;
  }
}

/**
 * @param {{lat:number, lon:number, radius:number, minMag?:number}} params  validati cu validateNearParams
 * @param {{signal?: AbortSignal}} [options]
 */
export async function fetchEarthquakesNear(params, { signal } = {}) {
  if (config.useMocks) {
    const { default: raw } = await import("../mocks/earthquakes.geojson?raw");
    const data = JSON.parse(raw);
    return { ...data, features: filterNear(data.features, params) };
  }
  const res = await fetch(`${config.apiBaseUrl}/api/earthquakes/near?${buildNearQuery(params)}`, {
    signal,
    headers: { Accept: "application/geo+json, application/json" },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new NearSearchError(body.error || `GET /api/earthquakes/near a raspuns cu ${res.status}`, res.status);
  }
  const data = await res.json();
  if (data?.type !== "FeatureCollection" || !Array.isArray(data.features)) {
    throw new NearSearchError("Raspuns invalid de la /api/earthquakes/near", 500);
  }
  return data;
}
