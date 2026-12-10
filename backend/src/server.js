require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
const { createRemoteJWKSet } = require("jose");
const { createAuth } = require("./middleware/auth");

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

app.get("/api/me", requireAuth, (req, res) => res.json(req.user));

const admin = express.Router();
admin.use(requireAuth, requireRole("admin"));
app.use("/api/admin", admin);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API pornit pe http://localhost:${PORT}`));