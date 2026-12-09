require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const START_YEAR = 1990;
const MIN_MAG = 2.5;
// dreptunghi aproximativ pentru România
const BBOX = { minlat: 43.5, maxlat: 48.4, minlon: 20.2, maxlon: 29.8 };

async function fetchYear(year) {
  const url =
    "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson" +
    `&starttime=${year}-01-01&endtime=${year + 1}-01-01` +
    `&minmagnitude=${MIN_MAG}` +
    `&minlatitude=${BBOX.minlat}&maxlatitude=${BBOX.maxlat}` +
    `&minlongitude=${BBOX.minlon}&maxlongitude=${BBOX.maxlon}` +
    "&orderby=time&limit=20000";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`USGS ${year}: HTTP ${res.status}`);
  const data = await res.json();
  return data.features;
}

function toRow(f) {
  const [lon, lat, depth] = f.geometry.coordinates;
  return {
    id: f.id,
    event_time: new Date(f.properties.time).toISOString(),
    lat,
    lon,
    depth_km: depth,
    magnitude: f.properties.mag,
    place: f.properties.place,
    source: "USGS",
    geom: `SRID=4326;POINT(${lon} ${lat})`,
  };
}

async function main() {
  const lastYear = new Date().getFullYear();
  let total = 0;
  for (let y = START_YEAR; y <= lastYear; y++) {
    const rows = (await fetchYear(y)).map(toRow);
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabase
        .from("earthquakes")
        .upsert(rows.slice(i, i + 500), { onConflict: "id" });
      if (error) throw error;
    }
    total += rows.length;
    console.log(`${y}: ${rows.length} cutremure`);
  }
  console.log(`Gata. Total: ${total}`);
}

main().catch((e) => {
  console.error("Eroare:", e.message || e);
  process.exit(1);
});