import { parseFilterForm, countActiveFilters, FILTER_LIMITS } from "./filterForm.js";

const FIELDS = [
  { key: "minMag", label: "Magnitudine min.", type: "number", step: "0.1", ...FILTER_LIMITS.magnitude },
  { key: "maxMag", label: "Magnitudine max.", type: "number", step: "0.1", ...FILTER_LIMITS.magnitude },
  { key: "minDepth", label: "Adâncime min. (km)", type: "number", step: "1", ...FILTER_LIMITS.depth },
  { key: "maxDepth", label: "Adâncime max. (km)", type: "number", step: "1", ...FILTER_LIMITS.depth },
  { key: "from", label: "De la", type: "date" },
  { key: "to", label: "Până la", type: "date" },
];

/**
 * T11: panoul de filtre (magnitudine, adancime, perioada).
 * @param {HTMLElement} container  #filters-slot
 * @param {(filters: object) => Promise<void>} onApply  incarca datele cu filtrele date
 */
export function mountFiltersPanel(container, onApply) {
  container.innerHTML = `
    <h2>Filtre <span class="badge" data-role="count" hidden></span></h2>
    <form class="filters" novalidate>
      <div class="filters-grid">
        ${FIELDS.map((f) => `
          <label class="field">
            <span>${f.label}</span>
            <input name="${f.key}" type="${f.type}"
              ${f.step ? `step="${f.step}"` : ""} ${f.min !== undefined ? `min="${f.min}" max="${f.max}"` : ""}
              ${f.type === "number" ? 'inputmode="decimal"' : ""} />
            <small class="field-error" data-error="${f.key}"></small>
          </label>`).join("")}
      </div>
      <div class="actions">
        <button class="btn primary" type="submit">Aplică</button>
        <button class="btn" type="reset">Resetează</button>
      </div>
    </form>`;

  const form = container.querySelector("form");
  const badge = container.querySelector('[data-role="count"]');
  const submit = form.querySelector('button[type="submit"]');

  function showErrors(errors) {
    for (const el of form.querySelectorAll("[data-error]")) {
      const msg = errors[el.dataset.error] ?? "";
      el.textContent = msg;
      form.elements[el.dataset.error].setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  async function apply(values) {
    const { filters, errors } = parseFilterForm(values);
    showErrors(errors);
    if (Object.keys(errors).length) return;
    const n = countActiveFilters(filters);
    badge.hidden = n === 0;
    badge.textContent = String(n);
    submit.disabled = true;
    try {
      await onApply(filters);
    } finally {
      submit.disabled = false;
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    apply(Object.fromEntries(new FormData(form)));
  });
  form.addEventListener("reset", () => {
    // dupa ce browserul goleste campurile
    setTimeout(() => apply({}), 0);
  });

  return { form };
}
