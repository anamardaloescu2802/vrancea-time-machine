import { formatNumber } from "../map/symbology.js";

export const LOCATION_LIMITS = {
  name: 100,
  lat: { min: -90, max: 90 },
  lon: { min: -180, max: 180 },
  radius_km: { min: 1, max: 1000 },
  min_magnitude: { min: 0, max: 10 },
};

export function parseNumber(raw) {
  const text = String(raw ?? "").trim().replace(",", ".");
  return text === "" ? null : Number(text);
}

export const inRange = (n, { min, max }) => n !== null && n >= min && n <= max;

export function parseLocationForm(values = {}) {
  const errors = {};
  const name = String(values.name ?? "").trim();
  const lat = parseNumber(values.lat);
  const lon = parseNumber(values.lon);
  const radius_km = parseNumber(values.radius_km);
  const min_magnitude = parseNumber(values.min_magnitude);
  const L = LOCATION_LIMITS;

  if (!name) errors.name = "Introdu un nume.";
  else if (name.length > L.name) errors.name = `Numele poate avea cel mult ${L.name} de caractere.`;

  if (lat === null) errors.lat = "Alege un punct pe hartă.";
  else if (!inRange(lat, L.lat)) errors.lat = `Între ${L.lat.min} și ${L.lat.max}.`;
  if (lon === null) errors.lon = lat === null ? "" : "Introdu longitudinea.";
  else if (!inRange(lon, L.lon)) errors.lon = `Între ${L.lon.min} și ${L.lon.max}.`;

  for (const key of ["radius_km", "min_magnitude"]) {
    const value = { radius_km, min_magnitude }[key];
    if (value !== null && !inRange(value, L[key])) errors[key] = `Între ${L[key].min} și ${L[key].max}.`;
  }

  return Object.keys(errors).length
    ? { location: null, errors }
    : { location: { name, lat, lon, radius_km, min_magnitude }, errors };
}

export function describeLocation({ radius_km, min_magnitude }) {
  const radius = radius_km === null ? "rază din setări" : `rază ${formatNumber(radius_km, "km", Number.isInteger(radius_km) ? 0 : 1)}`;
  const magnitude = min_magnitude === null ? "magnitudine din setări" : `M ≥ ${formatNumber(min_magnitude)}`;
  return `${radius} · ${magnitude}`;
}
