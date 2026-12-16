// T10: calcule de timp pentru TimeSlider, fara ArcGIS (testabile).

/**
 * Intervalul complet de timp al datelor, extins la ani intregi (UTC):
 * de la 1 ianuarie al primului an pana la 1 ianuarie al anului de dupa ultimul.
 * @param {Array<{properties:{event_time:string|number}}>} features
 * @returns {{start: Date, end: Date} | null}
 */
export function computeFullTimeExtent(features = []) {
  let min = Infinity;
  let max = -Infinity;
  for (const f of features) {
    const raw = f?.properties?.event_time;
    if (raw === null || raw === undefined || raw === "") continue;
    const t = new Date(raw).getTime();
    if (!Number.isFinite(t)) continue;
    if (t < min) min = t;
    if (t > max) max = t;
  }
  if (!Number.isFinite(min)) return null;
  const startYear = new Date(min).getUTCFullYear();
  const endYear = new Date(max).getUTCFullYear() + 1;
  return { start: new Date(Date.UTC(startYear, 0, 1)), end: new Date(Date.UTC(endYear, 0, 1)) };
}

/** Eticheta scurta a unui interval: „1990 – 2026” sau „2004”. */
export function formatYearRange(start, end) {
  if (!start || !end) return "";
  const a = new Date(start).getUTCFullYear();
  // capatul de sfarsit e exclusiv (1 ianuarie al anului urmator)
  const endDate = new Date(new Date(end).getTime() - 1);
  const b = endDate.getUTCFullYear();
  return a === b ? String(a) : `${a} – ${b}`;
}
