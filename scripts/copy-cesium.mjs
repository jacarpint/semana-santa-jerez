/**
 * Copia a /public los assets estáticos que necesitan Cesium y MapLibre.
 *
 * - Cesium: workers, assets y widgets deben servirse desde /cesium
 *   (window.CESIUM_BASE_URL = "/cesium/").
 * - MapLibre: el worker se sirve localmente desde /maplibre.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// --- Cesium ---------------------------------------------------------------
const cesiumSource = join(root, "node_modules", "cesium", "Build", "Cesium");
const cesiumTarget = join(root, "public", "cesium");

if (!existsSync(cesiumSource)) {
  console.log("[assets] cesium no instalado todavía, se omite.");
} else {
  mkdirSync(cesiumTarget, { recursive: true });
  for (const dir of ["Workers", "Assets", "Widgets", "ThirdParty"]) {
    const from = join(cesiumSource, dir);
    if (!existsSync(from)) continue;
    cpSync(from, join(cesiumTarget, dir), { recursive: true });
  }
  console.log("[assets] Cesium copiado a public/cesium");
}

// --- MapLibre -------------------------------------------------------------
const maplibreWorkers = ["maplibre-gl-worker.mjs", "maplibre-gl-worker.js"];
const maplibreTarget = join(root, "public", "maplibre");
mkdirSync(maplibreTarget, { recursive: true });

for (const file of maplibreWorkers) {
  const from = join(root, "node_modules", "maplibre-gl", "dist", file);
  if (existsSync(from)) {
    copyFileSync(from, join(maplibreTarget, file));
    console.log(`[assets] MapLibre worker copiado (${file})`);
    break;
  }
}

