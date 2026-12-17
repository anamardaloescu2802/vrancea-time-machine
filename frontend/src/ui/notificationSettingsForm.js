import { LOCATION_LIMITS, inRange, parseNumber } from "./locationForm.js";

export function parseSettingsForm({ enabled, in_app, email, ...raw }) {
  const errors = {};
  const numbers = {};
  for (const key of ["min_magnitude", "radius_km"]) {
    const { min, max } = LOCATION_LIMITS[key];
    numbers[key] = parseNumber(raw[key]);
    if (!inRange(numbers[key], { min, max })) errors[key] = `Introdu o valoare între ${min} și ${max}.`;
  }
  return Object.keys(errors).length
    ? { settings: null, errors }
    : { settings: { enabled, in_app, email, ...numbers }, errors };
}
