export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAuthForm(mode, values = {}) {
  const errors = {};
  const email = String(values.email ?? "").trim();
  const password = String(values.password ?? "");

  if (!email) errors.email = "Introdu adresa de email.";
  else if (!EMAIL_RE.test(email)) errors.email = "Adresa de email nu este validă.";

  if (!password) errors.password = "Introdu parola.";
  else if (mode === "register") {
    if (password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Parola trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`;
    } else if (password !== String(values.confirm ?? "")) {
      errors.confirm = "Parolele nu coincid.";
    }
  }

  return Object.keys(errors).length
    ? { credentials: null, errors }
    : { credentials: { email, password }, errors };
}

const MESSAGES = {
  invalid_credentials: "Email sau parolă greșită.",
  user_already_exists: "Există deja un cont cu acest email.",
  email_exists: "Există deja un cont cu acest email.",
  weak_password: "Parola este prea slabă. Alege una mai lungă sau mai complexă.",
  email_address_invalid: "Adresa de email nu este acceptată.",
  validation_failed: "Datele introduse nu sunt valide.",
  email_not_confirmed: "Confirmă adresa de email înainte de autentificare.",
  signup_disabled: "Înregistrarea este dezactivată momentan.",
  user_banned: "Contul este suspendat.",
  over_request_rate_limit: "Prea multe încercări. Așteaptă puțin și încearcă din nou.",
  over_email_send_rate_limit: "Prea multe încercări. Așteaptă puțin și încearcă din nou.",
};

export function authErrorMessage(error) {
  if (MESSAGES[error?.code]) return MESSAGES[error.code];
  if (error?.status === 429) return MESSAGES.over_request_rate_limit;
  if (error?.name === "AuthRetryableFetchError" || error instanceof TypeError) {
    return "Serviciul de autentificare nu răspunde. Verifică conexiunea.";
  }
  return "A apărut o eroare. Încearcă din nou.";
}
