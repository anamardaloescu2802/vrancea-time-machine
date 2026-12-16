import { login, register, getUser } from "../api/auth.js";
import { validateAuthForm, authErrorMessage, MIN_PASSWORD_LENGTH } from "./authForm.js";

const MODES = {
  login: { title: "Autentificare", submit: "Intră în cont", question: "Nu ai cont?", other: "Înregistrează-te" },
  register: { title: "Cont nou", submit: "Creează contul", question: "Ai deja cont?", other: "Autentifică-te" },
};

let dialog = null;
let mode = "login";
let waiting = null;

function build() {
  dialog = document.createElement("dialog");
  dialog.className = "auth-dialog";
  dialog.setAttribute("aria-labelledby", "auth-title");
  dialog.innerHTML = `
    <form class="auth-form" novalidate>
      <div class="auth-head">
        <h2 id="auth-title"></h2>
        <button class="btn" type="button" data-role="close" aria-label="Închide">✕</button>
      </div>
      <p class="muted" data-role="message" role="status"></p>
      <label class="field"><span>Email</span>
        <input name="email" type="email" autocomplete="username" />
        <small class="field-error" data-error="email"></small></label>
      <label class="field"><span>Parolă</span>
        <input name="password" type="password" />
        <small class="field-error" data-error="password"></small></label>
      <label class="field" data-role="confirm"><span>Confirmă parola</span>
        <input name="confirm" type="password" autocomplete="new-password" />
        <small class="field-error" data-error="confirm"></small></label>
      <p class="field-error auth-error" data-role="error" role="alert"></p>
      <button class="btn primary" type="submit"></button>
      <p class="auth-switch"><span data-role="question"></span>
        <button class="link" type="button" data-role="switch"></button></p>
    </form>`;
  document.body.append(dialog);

  const form = dialog.querySelector("form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submit(form);
  });
  role("close").addEventListener("click", () => dialog.close());
  role("switch").addEventListener("click", () => setMode(mode === "login" ? "register" : "login"));
  dialog.addEventListener("close", () => {
    form.reset();
    const { resolve } = waiting;
    waiting = null;
    resolve(getUser());
  });
}

const role = (name) => dialog.querySelector(`[data-role="${name}"]`);

function showErrors(errors, general = "") {
  for (const el of dialog.querySelectorAll("[data-error]")) {
    const msg = errors[el.dataset.error] ?? "";
    el.textContent = msg;
    dialog.querySelector(`[name="${el.dataset.error}"]`).setAttribute("aria-invalid", String(Boolean(msg)));
  }
  role("error").textContent = general;
}

function setMode(next, message = "") {
  mode = next;
  const text = MODES[mode];
  const isRegister = mode === "register";
  dialog.querySelector("#auth-title").textContent = text.title;
  dialog.querySelector('[type="submit"]').textContent = text.submit;
  role("question").textContent = text.question;
  role("switch").textContent = text.other;
  role("message").textContent = message;
  role("confirm").hidden = !isRegister;
  const password = dialog.querySelector('[name="password"]');
  password.autocomplete = isRegister ? "new-password" : "current-password";
  password.placeholder = isRegister ? `minimum ${MIN_PASSWORD_LENGTH} caractere` : "";
  showErrors({});
}

async function submit(form) {
  const { credentials, errors } = validateAuthForm(mode, Object.fromEntries(new FormData(form)));
  showErrors(errors);
  if (!credentials) {
    form.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  const buttons = [form.querySelector('[type="submit"]'), role("switch")];
  buttons.forEach((b) => { b.disabled = true; });
  try {
    if (mode === "login") {
      await login(credentials);
    } else if ((await register(credentials)).needsConfirmation) {
      setMode("login", "Ți-am trimis un email. Confirmă adresa, apoi intră în cont.");
      return;
    }
    dialog.close();
  } catch (err) {
    showErrors({}, authErrorMessage(err));
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
  }
}

export function openAuthDialog({ mode: initial = "login", message = "" } = {}) {
  if (!dialog) build();
  if (waiting) return waiting.promise;
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  waiting = { promise, resolve };
  setMode(initial, message);
  dialog.showModal();
  return promise;
}
