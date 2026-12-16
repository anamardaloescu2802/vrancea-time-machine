// T11: citirea si validarea valorilor din panoul de filtre (fara DOM, testabil).

export const FILTER_LIMITS = {
  magnitude: { min: 0, max: 10 },
  depth: { min: 0, max: 700 },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseNumber(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return null;
  const n = Number(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Transforma valorile brute din formular in filtrele pentru API.
 * Intrare: { minMag, maxMag, minDepth, maxDepth, from, to } (string-uri din input-uri)
 * Iesire: { filters, errors } — errors e un obiect camp -> mesaj; filters e gol daca exista erori.
 * `from`/`to` sunt zile (YYYY-MM-DD) incluse complet, in UTC.
 */
export function parseFilterForm(values = {}) {
  const errors = {};
  const filters = {};

  const ranges = [
    ["minMag", "maxMag", FILTER_LIMITS.magnitude, "Magnitudinea"],
    ["minDepth", "maxDepth", FILTER_LIMITS.depth, "Adâncimea"],
  ];
  for (const [minKey, maxKey, limits, name] of ranges) {
    const min = parseNumber(values[minKey]);
    const max = parseNumber(values[maxKey]);
    for (const [key, v] of [[minKey, min], [maxKey, max]]) {
      if (v === null) continue;
      if (Number.isNaN(v)) errors[key] = `${name} trebuie să fie un număr.`;
      else if (v < limits.min || v > limits.max) errors[key] = `${name} trebuie să fie între ${limits.min} și ${limits.max}.`;
      else filters[key] = v;
    }
    if (filters[minKey] !== undefined && filters[maxKey] !== undefined && filters[minKey] > filters[maxKey]) {
      errors[maxKey] = `${name} maximă trebuie să fie ≥ cea minimă.`;
    }
  }

  for (const key of ["from", "to"]) {
    const raw = String(values[key] ?? "").trim();
    if (!raw) continue;
    if (!DATE_RE.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`))) {
      errors[key] = "Dată invalidă.";
    } else {
      filters[key] = key === "from" ? `${raw}T00:00:00.000Z` : `${raw}T23:59:59.999Z`;
    }
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    errors.to = "Data de sfârșit trebuie să fie după cea de început.";
  }

  return Object.keys(errors).length ? { filters: {}, errors } : { filters, errors };
}

/** Numarul de filtre active (pentru eticheta din panou). */
export function countActiveFilters(filters = {}) {
  return Object.values(filters).filter((v) => v !== undefined && v !== null && v !== "").length;
}
