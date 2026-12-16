import { authAvailable, logout, onAuthChange } from "../api/auth.js";
import { openAuthDialog } from "./authDialog.js";

export function mountAuthSlot(container) {
  if (!authAvailable) {
    container.innerHTML = `<button class="btn" type="button" disabled
      title="Completează VITE_SUPABASE_URL și VITE_SUPABASE_PUBLISHABLE_KEY în .env">Login</button>`;
    return;
  }

  container.innerHTML = `
    <span class="field-error" data-role="error" role="alert"></span>
    <a class="btn" href="#setari" data-role="settings" title="Setări notificări" aria-label="Setări notificări" hidden>🔔<span class="wide-only"> Setări notificări</span></a>
    <span class="auth-email" data-role="email" hidden></span>
    <button class="btn" type="button" data-role="login">Login</button>
    <button class="btn" type="button" data-role="logout" hidden>Logout</button>`;
  const [error, settings, email, loginBtn, logoutBtn] = ["error", "settings", "email", "login", "logout"]
    .map((name) => container.querySelector(`[data-role="${name}"]`));

  loginBtn.addEventListener("click", () => openAuthDialog());
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    error.textContent = "";
    try {
      await logout();
    } catch (err) {
      console.error(err);
      error.textContent = "Delogarea a eșuat.";
    } finally {
      logoutBtn.disabled = false;
    }
  });

  onAuthChange((user) => {
    email.textContent = user?.email ?? "";
    email.title = user?.email ?? "";
    email.hidden = settings.hidden = logoutBtn.hidden = !user;
    loginBtn.hidden = Boolean(user);
  });
}
