require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
const { createRemoteJWKSet } = require("jose");
const { createAuth } = require("./middleware/auth");
const { createLocationsRouter } = require("./routes/locations");
const { createNotificationSettingsRouter } = require("./routes/notificationSettings");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const { requireAuth, requireRole } = createAuth({
  supabase,
  keys: createRemoteJWKSet(new URL(process.env.SUPABASE_JWKS_URL)),
  issuer: `${process.env.SUPABASE_URL}/auth/v1`,
});

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

// GET /api/earthquakes?from=2020-01-01&to=2024-01-01&minMag=3&maxDepth=150&limit=5000
app.get("/api/earthquakes", async (req, res) => {
  const { from, to, minMag, maxDepth } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 5000, 20000);

  let q = supabase
    .from("earthquakes")
    .select("id, event_time, lat, lon, depth_km, magnitude, place")
    .order("event_time", { ascending: false })
    .limit(limit);

  if (from) q = q.gte("event_time", from);
  if (to) q = q.lte("event_time", to);
  if (minMag) q = q.gte("magnitude", Number(minMag));
  if (maxDepth) q = q.lte("depth_km", Number(maxDepth));

  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    type: "FeatureCollection",
    features: data.map((e) => ({
      type: "Feature",
      id: e.id,
      geometry: { type: "Point", coordinates: [e.lon, e.lat] },
      properties: {
        id: e.id,
        event_time: e.event_time,
        magnitude: e.magnitude,
        depth_km: e.depth_km,
        place: e.place,
      },
    })),
  });
});

// T16: GET /api/earthquakes/near?lat=45.7&lon=26.6&radius=50&minMag=3&limit=1000
// radius in km; rezultatele sunt sortate dupa distanta
app.get("/api/earthquakes/near", async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  const radius = parseFloat(req.query.radius);
  const minMag = parseFloat(req.query.minMag ?? "0");
  const limit = Math.min(parseInt(req.query.limit) || 1000, 5000);

  if (
    ![lat, lon, radius].every(Number.isFinite) ||
    lat < -90 || lat > 90 ||
    lon < -180 || lon > 180 ||
    radius <= 0 || radius > 1000
  ) {
    return res.status(400).json({
      error: "Parametri invalizi: lat (-90..90), lon (-180..180), radius in km (0..1000)",
    });
  }

  const { data, error } = await supabase.rpc("earthquakes_near", {
    p_lat: lat,
    p_lon: lon,
    p_radius_km: radius,
    p_min_mag: Number.isFinite(minMag) ? minMag : 0,
    p_limit: limit,
  });
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    type: "FeatureCollection",
    features: data.map((e) => ({
      type: "Feature",
      id: e.id,
      geometry: { type: "Point", coordinates: [e.lon, e.lat] },
      properties: {
        id: e.id,
        event_time: e.event_time,
        magnitude: e.magnitude,
        depth_km: e.depth_km,
        place: e.place,
        distance_km: Math.round(e.distance_km * 10) / 10,
      },
    })),
  });
});

// T20: GET /api/stats?minMag=2
app.get("/api/stats", async (req, res) => {
  const minMag = parseFloat(req.query.minMag ?? "0");
  const { data, error } = await supabase.rpc("earthquake_stats", {
    p_min_mag: Number.isFinite(minMag) ? minMag : 0,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// T29: GET /api/risk?lat=44.43&lon=26.10&radius=100
app.get("/api/risk", async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  const radius = parseFloat(req.query.radius ?? "100");

  if (
    ![lat, lon, radius].every(Number.isFinite) ||
    lat < -90 || lat > 90 ||
    lon < -180 || lon > 180 ||
    radius <= 0 || radius > 500
  ) {
    return res.status(400).json({
      error: "Parametri invalizi: lat (-90..90), lon (-180..180), radius in km (0..500)",
    });
  }

  const { data, error } = await supabase.rpc("seismic_risk", {
    p_lat: lat,
    p_lon: lon,
    p_radius_km: radius,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// T34: POST /api/felt  (necesita login)
// body: { "lat": 45.7, "lon": 26.6, "intensity": 3, "earthquake_id": "us7000tyw8" }
app.post("/api/felt", requireAuth, async (req, res) => {
  const lat = Number(req.body.lat);
  const lon = Number(req.body.lon);
  const intensity = Number(req.body.intensity);
  const earthquakeId = req.body.earthquake_id || null;

  if (
    !Number.isFinite(lat) || lat < -90 || lat > 90 ||
    !Number.isFinite(lon) || lon < -180 || lon > 180 ||
    !Number.isInteger(intensity) || intensity < 1 || intensity > 5
  ) {
    return res.status(400).json({
      error: "Parametri invalizi: lat, lon si intensity (intreg 1..5)",
    });
  }

  const { data, error } = await supabase
    .from("felt_reports")
    .insert({
      user_id: req.user.id, // daca /api/me arata "sub" in loc de "id", schimba in req.user.sub
      earthquake_id: earthquakeId,
      intensity,
      lat,
      lon,
    })
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// T34: GET /api/felt?earthquake_id=...&limit=1000  (public, GeoJSON)
app.get("/api/felt", async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 1000, 5000);
  let q = supabase
    .from("felt_reports")
    .select("id, earthquake_id, intensity, lat, lon, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (req.query.earthquake_id) q = q.eq("earthquake_id", req.query.earthquake_id);

  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    type: "FeatureCollection",
    features: data.map((r) => ({
      type: "Feature",
      id: r.id,
      geometry: { type: "Point", coordinates: [r.lon, r.lat] },
      properties: {
        id: r.id,
        earthquake_id: r.earthquake_id,
        intensity: r.intensity,
        created_at: r.created_at,
      },
    })),
  });
});

app.get("/api/me", requireAuth, (req, res) => res.json(req.user));

app.use("/api/locations", createLocationsRouter({ supabase, requireAuth }));
app.use("/api/notification-settings", createNotificationSettingsRouter({ supabase, requireAuth }));

const admin = express.Router();
admin.use(requireAuth, requireRole("admin"));
app.use("/api/admin", admin);

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, (err) => {
  if (err) {
    console.error("Eroare la pornire:", err);
    process.exit(1);
  }
  console.log(`API pornit pe http://localhost:${PORT}`);
});
server.on("error", (err) => {
  console.error("Eroare server:", err);
  process.exit(1);
});