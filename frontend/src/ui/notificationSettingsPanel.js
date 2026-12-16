import { authAvailable, getUser, onAuthChange } from "../api/auth.js";
import { fetchNotificationSettings, saveNotificationSettings } from "../api/notificationSettings.js";
import { openAuthDialog } from "./authDialog.js";
import { parseSettingsForm } from "./notificationSettingsForm.js";

const CHECKBOXES = ["enabled", "in_app", "email"];
const NUMBERS = ["min_magnitude", "radius_km"];

export function mountNotificationSettingsPanel(container) {
  container.innerHTML = `
    <h2>Setări notificări</h2>
    <p class="status" data-role="status" role="status"></p>
    <button class="btn primary" type="button" data-role="login">Login</button>
    <form class="settings-form" novalidate hidden>
      <label class="check"><input type="checkbox" name="enabled" /> Vreau notificări la cutremure noi</label>
      <fieldset data-role="details">
        <div class="filters-grid">
          <label class="field"><span>Magnitudine min.</span>
            <input name="min_magnitude" type="number" step="0.1" inputmode="decimal" />
            <small class="field-error" data-error="min_magnitude"></small></label>
          <label class="field"><span>Rază (km)</span>
            <input name="radius_km" type="number" step="any" inputmode="decimal" />
            <small class="field-error" data-error="radius_km"></small></label>
        </div>
        <small class="muted">Se aplică locațiilor care nu au propria rază sau magnitudine.</small>
        <label class="check"><input type="checkbox" name="in_app" /> În aplicație</label>
        <label class="check"><input type="checkbox" name="email" /> Pe email</label>
        <p class="field-error" data-role="no-channel" hidden>Niciun canal ales: nu vei primi notificări.</p>
      </fieldset>
      <div class="actions"><button class="btn primary" type="submit">Salvează</button></div>
    </form>`;

  const role = (name) => container.querySelector(`[data-role="${name}"]`);
  const form = container.querySelector("form");
  const fields = form.elements;
  const submit = form.querySelector('[type="submit"]');

  function setStatus(text, isError = false) {
    role("status").textContent = text;
    role("status").classList.toggle("error", isError);
  }

  function showErrors(errors) {
    for (const key of NUMBERS) {
      form.querySelector(`[data-error="${key}"]`).textContent = errors[key] ?? "";
      fields[key].setAttribute("aria-invalid", String(key in errors));
    }
  }

  function refresh() {
    role("details").disabled = !fields.enabled.checked;
    role("no-channel").hidden = !fields.enabled.checked || fields.in_app.checked || fields.email.checked;
  }

  function fill(settings) {
    CHECKBOXES.forEach((key) => { fields[key].checked = settings[key]; });
    NUMBERS.forEach((key) => { fields[key].value = settings[key]; });
    showErrors({});
    refresh();
  }

  async function load() {
    const user = getUser();
    form.hidden = true;
    role("login").hidden = Boolean(user) || !authAvailable;
    if (!user) {
      setStatus(authAvailable ? "Intră în cont ca să-ți setezi notificările." : "Autentificarea nu este configurată.");
      return;
    }
    setStatus("Se încarcă setările…");
    try {
      const settings = await fetchNotificationSettings();
      if (getUser()?.id !== user.id) return;
      fill(settings);
      form.hidden = false;
      setStatus("");
    } catch (err) {
      console.error(err);
      if (getUser()?.id === user.id) setStatus("Setările nu pot fi încărcate acum.", true);
    }
  }

  role("login").addEventListener("click", () => openAuthDialog());
  form.addEventListener("input", () => {
    setStatus("");
    refresh();
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    // FormData omite campurile dezactivate
    const values = Object.fromEntries([
      ...CHECKBOXES.map((key) => [key, fields[key].checked]),
      ...NUMBERS.map((key) => [key, fields[key].value]),
    ]);
    const { settings, errors } = parseSettingsForm(values);
    showErrors(errors);
    if (!settings) return;
    submit.disabled = true;
    setStatus("Se salvează…");
    try {
      fill(await saveNotificationSettings(settings));
      setStatus("Setările au fost salvate.");
    } catch (err) {
      console.error(err);
      showErrors(err.fields ?? {});
      if (err.status !== 401) setStatus("Setările nu au putut fi salvate. Încearcă din nou.", true);
    } finally {
      submit.disabled = false;
    }
  });

  onAuthChange(load);
}
