import { defineConfig } from "vite";

// In WSL, pe discurile Windows (/mnt/c, /mnt/e...) modificarile de fisiere nu genereaza
// evenimente inotify, deci Vite nu ar vedea schimbarile fara polling.
const onWindowsDrive = process.cwd().startsWith("/mnt/");

export default defineConfig({
  server: {
    port: 5173,
    watch: onWindowsDrive ? { usePolling: true, interval: 300 } : undefined,
  },
  build: { target: "es2022", chunkSizeWarningLimit: 5000 },
  test: { environment: "node" },
});
