import { authAvailable, getUser, onAuthChange } from "../api/auth.js";
import { fetchLocations, createLocation, updateLocation, deleteLocation } from "../api/locations.js";
import { createLocationsLayer } from "../map/locationsLayer.js";
import { openAuthDialog } from "./authDialog.js";
import { LOCATION_LIMITS as L, parseLocationForm, describeLocation } from "./locationForm.js";

const LOAD_ERROR = "Locațiile nu pot fi încărcate acum.";
const SAVE_ERROR = "Locația nu a putut fi salvată. Încearcă din nou.";

export function mountLocationsPanel(container, view, { setPanelOpen }) {
  container.innerHTML = `
    <h2>Locațiile mele</h2>
    <p class="status" data-role="status" role="status"></p>
    <ul class="location-list" data-role="list"></ul>
    <button class="btn primary" type="button" data-role="add">Adaugă locație</button>
    <form class="location-form" novalidate hidden>
      <h2 data-role="form-title"></h2>
      <label class="field"><span>Nume</span>
        <input name="name" maxlength="${L.name}" placeholder="ex. Acasă" />
        <small class="field-error" data-error="name"></small></label>
      <button class="btn" type="button" data-role="pick" aria-pressed="false">📍 Alege punct pe hartă</button>
      <small class="muted" data-role="hint" hidden>Dă click pe hartă pentru a alege punctul.</small>
      <div class="filters-grid">
        <label class="field"><span>Latitudine</span>
          <input name="lat" type="number" step="any" inputmode="decimal" />
          <small class="field-error" data-error="lat"></small></label>
        <label class="field"><span>Longitudine</span>
          <input name="lon" type="number" step="any" inputmode="decimal" />
          <small class="field-error" data-error="lon"></small></label>
        <label class="field"><span>Rază (km)</span>
          <input name="radius_km" type="number" step="any" placeholder="din setări" inputmode="decimal" />
          <small class="field-error" data-error="radius_km"></small></label>
        <label class="field"><span>Magnitudine min.</span>
          <input name="min_magnitude" type="number" step="0.1" placeholder="din setări" inputmode="decimal" />
          <small class="field-error" data-error="min_magnitude"></small></label>
      </div>
      <small class="muted">Raza și magnitudinea lăsate goale se iau din setările de notificare.</small>
      <p class="field-error" data-role="error" role="alert"></p>
      <div class="actions">
        <button class="btn primary" type="submit">Salvează</button>
        <button class="btn" type="button" data-role="cancel">Renunță</button>
      </div>
    </form>`;

  const role = (name) => container.querySelector(`[data-role="${name}"]`);
  const form = container.querySelector("form");
  const layer = createLocationsLayer(view);
  const mapHint = document.createElement("p");
  mapHint.className = "map-hint";
  mapHint.textContent = "Atinge harta pentru a alege punctul.";
  mapHint.hidden = true;
  view.container.parentElement.append(mapHint);

  let locations = [];
  let editingId = null;
  let picking = false;

  function setStatus(text, isError = false) {
    role("status").textContent = text;
    role("status").classList.toggle("error", isError);
  }

  function setPicking(on) {
    picking = on;
    role("pick").setAttribute("aria-pressed", String(on));
    role("pick").classList.toggle("active", on);
    role("hint").hidden = mapHint.hidden = !on;
    view.container.style.cursor = on ? "crosshair" : "";
  }

  function showErrors(errors, general = "") {
    for (const el of form.querySelectorAll("[data-error]")) {
      el.textContent = errors[el.dataset.error] ?? "";
      form.elements[el.dataset.error].setAttribute("aria-invalid", String(el.dataset.error in errors));
    }
    role("error").textContent = general;
  }

  function button(text, label, onClick) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "btn";
    el.textContent = text;
    el.setAttribute("aria-label", label);
    el.addEventListener("click", onClick);
    return el;
  }

  function render() {
    layer.showLocations(locations);
    role("list").replaceChildren(...locations.map((l) => {
      const li = document.createElement("li");
      const open = document.createElement("button");
      open.type = "button";
      open.className = "result";
      const name = document.createElement("strong");
      name.textContent = l.name;
      const details = document.createElement("span");
      details.className = "muted";
      details.textContent = describeLocation(l);
      open.append(name, details);
      open.addEventListener("click", () => {
        setPanelOpen(false);
        view.goTo(layer.showDraft(l)).catch(() => {});
      });
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        button("Editează", `Editează ${l.name}`, () => openForm(l)),
        button("Șterge", `Șterge ${l.name}`, (e) => remove(l, e.currentTarget)),
      );
      li.append(open, actions);
      return li;
    }));
    if (!getUser()) setStatus(authAvailable ? "Intră în cont ca să-ți salvezi locațiile." : "Autentificarea nu este configurată.");
    else setStatus(locations.length ? "" : "Nu ai nicio locație salvată.");
  }

  function openForm(location = null) {
    editingId = location?.id ?? null;
    form.reset();
    showErrors({});
    role("form-title").textContent = location ? "Editează locația" : "Locație nouă";
    for (const [key, value] of Object.entries(location ?? {})) {
      if (form.elements[key]) form.elements[key].value = value ?? "";
    }
    form.hidden = false;
    role("list").hidden = role("add").hidden = true;
    if (location) view.goTo(layer.showDraft(location)).catch(() => {});
    else layer.clearDraft();
    form.elements.name.focus();
  }

  function closeForm() {
    setPicking(false);
    form.hidden = true;
    role("list").hidden = false;
    role("add").hidden = !authAvailable;
    layer.clearDraft();
  }

  async function load() {
    const user = getUser();
    locations = [];
    closeForm();
    render();
    if (!user) return;
    setStatus("Se încarcă locațiile…");
    try {
      const data = await fetchLocations();
      if (getUser()?.id !== user.id) return;
      locations = data;
      render();
    } catch (err) {
      console.error(err);
      if (getUser()?.id === user.id) setStatus(LOAD_ERROR, true);
    }
  }

  async function remove(location, btn) {
    if (!window.confirm(`Ștergi locația „${location.name}”?`)) return;
    btn.disabled = true;
    try {
      await deleteLocation(location.id);
    } catch (err) {
      if (err.status !== 404) {
        console.error(err);
        btn.disabled = false;
        if (err.status !== 401) setStatus("Locația nu a putut fi ștearsă.", true);
        return;
      }
    }
    locations = locations.filter((l) => l.id !== location.id);
    if (form.hidden) layer.clearDraft();
    else if (editingId === location.id) closeForm();
    render();
  }

  role("add").addEventListener("click", async () => {
    if (!getUser() && !(await openAuthDialog({ message: "Intră în cont ca să salvezi locația." }))) return;
    openForm();
  });
  role("cancel").addEventListener("click", closeForm);
  role("pick").addEventListener("click", () => {
    setPicking(!picking);
    if (picking) setPanelOpen(false);
  });

  view.on("click", (event) => {
    if (!picking) return;
    event.stopPropagation();
    const lat = Number(event.mapPoint.latitude.toFixed(5));
    const lon = Number(event.mapPoint.longitude.toFixed(5));
    form.elements.lat.value = lat;
    form.elements.lon.value = lon;
    showErrors({});
    layer.showDraft({ lat, lon, radius_km: Number(form.elements.radius_km.value) || null });
    setPicking(false);
    setPanelOpen(true);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { location, errors } = parseLocationForm(Object.fromEntries(new FormData(form)));
    showErrors(errors);
    if (!location) return;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const id = editingId;
      const saved = id === null ? await createLocation(location) : await updateLocation(id, location);
      locations = id === null ? [...locations, saved] : locations.map((l) => (l.id === id ? saved : l));
      closeForm();
      render();
    } catch (err) {
      console.error(err);
      if (err.status === 404) showErrors({}, "Locația nu mai există.");
      else showErrors(err.fields ?? {}, err.fields ? "" : SAVE_ERROR);
    } finally {
      submit.disabled = false;
    }
  });

  onAuthChange(load);

  return { cancelPicking: () => setPicking(false), setActive: layer.setDraftVisible };
}
