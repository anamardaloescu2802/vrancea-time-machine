// Configuratia frontend-ului, citita din .env (variabilele VITE_*).
const env = import.meta.env ?? {};

export const config = {
  apiBaseUrl: (env.VITE_API_BASE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  useMocks: String(env.VITE_USE_MOCKS ?? "false").toLowerCase() === "true",
  supabaseUrl: (env.VITE_SUPABASE_URL || "").replace(/\/+$/, ""),
  supabaseKey: env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
  arcgisApiKey: env.VITE_ARCGIS_API_KEY || "",
  basemap: env.VITE_ARCGIS_BASEMAP || "topo-vector",
  // Centrul initial: Romania, cu zona Vrancea in prim-plan
  initialCenter: [25.3, 45.9],
  initialZoom: 7,
};
