const express = require("express");
const { isNumberIn } = require("../validate");

const COLUMNS = "enabled, min_magnitude, radius_km, in_app, email";

function parseSettings(body) {
  const { enabled, min_magnitude, radius_km, in_app, email } = body ?? {};
  const settings = { enabled, min_magnitude, radius_km, in_app, email };
  const fields = {};
  for (const key of ["enabled", "in_app", "email"]) {
    if (typeof settings[key] !== "boolean") fields[key] = "Valoarea trebuie să fie true sau false.";
  }
  if (!isNumberIn(min_magnitude, 0, 10)) fields.min_magnitude = "Magnitudinea trebuie să fie între 0 și 10.";
  if (!isNumberIn(radius_km, 1, 1000)) fields.radius_km = "Raza trebuie să fie între 1 și 1000 km.";
  return { settings, fields };
}

function createNotificationSettingsRouter({ supabase, requireAuth }) {
  // Cheia secreta ocoleste RLS, deci filtram mereu dupa user_id
  const router = express.Router();
  router.use(requireAuth);

  function reply(res, { data, error }) {
    if (error) {
      console.error("notification_settings:", error.message);
      return res.status(500).json({ error: "Eroare la baza de date" });
    }
    res.json(data);
  }

  router.get("/", async (req, res) => {
    reply(res, await supabase
      .from("notification_settings")
      .select(COLUMNS)
      .eq("user_id", req.user.id)
      .single());
  });

  router.put("/", async (req, res) => {
    const { settings, fields } = parseSettings(req.body);
    if (Object.keys(fields).length) return res.status(400).json({ error: "Date invalide", fields });
    reply(res, await supabase
      .from("notification_settings")
      .update(settings)
      .eq("user_id", req.user.id)
      .select(COLUMNS)
      .single());
  });

  return router;
}

module.exports = { createNotificationSettingsRouter };
