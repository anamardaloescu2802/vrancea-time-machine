const express = require("express");
const { isNumberIn } = require("../validate");

const COLUMNS = "id, name, lat, lon, radius_km, min_magnitude";
const MAX_NAME = 100;

function parseLocation(body) {
  const { name, lat, lon, radius_km = null, min_magnitude = null } = body ?? {};
  const fields = {};
  const cleanName = typeof name === "string" ? name.trim() : "";

  if (!cleanName || cleanName.length > MAX_NAME) fields.name = `Numele trebuie să aibă între 1 și ${MAX_NAME} de caractere.`;
  if (!isNumberIn(lat, -90, 90)) fields.lat = "Latitudinea trebuie să fie între -90 și 90.";
  if (!isNumberIn(lon, -180, 180)) fields.lon = "Longitudinea trebuie să fie între -180 și 180.";
  if (radius_km !== null && !isNumberIn(radius_km, 1, 1000)) fields.radius_km = "Raza trebuie să fie între 1 și 1000 km.";
  if (min_magnitude !== null && !isNumberIn(min_magnitude, 0, 10)) fields.min_magnitude = "Magnitudinea trebuie să fie între 0 și 10.";

  return { location: { name: cleanName, lat, lon, radius_km, min_magnitude }, fields };
}

function createLocationsRouter({ supabase, requireAuth }) {
  // Cheia secreta ocoleste RLS, deci filtram mereu dupa user_id
  const router = express.Router();
  router.use(requireAuth);

  router.param("id", (req, res, next, id) => {
    if (!/^\d{1,18}$/.test(id)) return res.status(404).json({ error: "not_found" });
    next();
  });

  function validate(req, res, next) {
    const { location, fields } = parseLocation(req.body);
    if (Object.keys(fields).length) return res.status(400).json({ error: "Date invalide", fields });
    res.locals.location = location;
    next();
  }

  function dbError(res, error) {
    console.error("monitored_locations:", error.message);
    return res.status(500).json({ error: "Eroare la baza de date" });
  }

  router.get("/", async (req, res) => {
    const { data, error } = await supabase
      .from("monitored_locations")
      .select(COLUMNS)
      .eq("user_id", req.user.id)
      .order("id");
    if (error) return dbError(res, error);
    res.json(data);
  });

  router.post("/", validate, async (req, res) => {
    const { data, error } = await supabase
      .from("monitored_locations")
      .insert({ ...res.locals.location, user_id: req.user.id })
      .select(COLUMNS)
      .single();
    if (error) return dbError(res, error);
    res.status(201).json(data);
  });

  router.put("/:id", validate, async (req, res) => {
    const { data, error } = await supabase
      .from("monitored_locations")
      .update(res.locals.location)
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select(COLUMNS)
      .maybeSingle();
    if (error) return dbError(res, error);
    if (!data) return res.status(404).json({ error: "not_found" });
    res.json(data);
  });

  router.delete("/:id", async (req, res) => {
    const { data, error } = await supabase
      .from("monitored_locations")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();
    if (error) return dbError(res, error);
    if (!data) return res.status(404).json({ error: "not_found" });
    res.status(204).end();
  });

  return router;
}

module.exports = { createLocationsRouter, parseLocation };
