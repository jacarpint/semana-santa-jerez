/**
 * Geocodifica puntos reales de Jerez de la Frontera con Nominatim (OSM).
 * Uso: node scripts/geocode.mjs > scripts/_geo.json
 * Requiere conexión a internet. Respeta 1 req/s (política de Nominatim).
 */
import { writeFileSync } from "node:fs";

const QUERIES = [
  // Templos y lugares de salida
  "Catedral de Jerez de la Frontera",
  "Iglesia de San Miguel, Jerez de la Frontera",
  "Iglesia de San Mateo, Jerez de la Frontera",
  "Iglesia de Santiago, Jerez de la Frontera",
  "Iglesia de San Juan de los Caballeros, Jerez de la Frontera",
  "Basílica de la Merced, Jerez de la Frontera",
  "Iglesia de Santo Domingo, Jerez de la Frontera",
  "Iglesia de San Marcos, Jerez de la Frontera",
  "Iglesia de San Lucas, Jerez de la Frontera",
  "Iglesia de la Victoria, Jerez de la Frontera",
  "Iglesia de la Compañía de Jesús, Jerez de la Frontera",
  "Santuario de San José, Jerez de la Frontera",
  "Capilla de los Desamparados, Jerez de la Frontera",
  "Parroquia de San Pedro, Jerez de la Frontera",
  "Iglesia de San Dionisio, Jerez de la Frontera",
  // Plazas y calles
  "Plaza del Arenal, Jerez de la Frontera",
  "Alameda Cristina, Jerez de la Frontera",
  "Plaza del Mamelón, Jerez de la Frontera",
  "Plaza del Arroyo, Jerez de la Frontera",
  "Calle Larga, Jerez de la Frontera",
  "Calle Porvera, Jerez de la Frontera",
  "Plaza de San Juan, Jerez de la Frontera",
  "Plaza de Santiago, Jerez de la Frontera",
  "Plaza de la Asunción, Jerez de la Frontera",
  "Plaza de Belén, Jerez de la Frontera",
  "Plaza de la Yerba, Jerez de la Frontera",
  "Plaza de las Angustias, Jerez de la Frontera",
  "Calle Ancha, Jerez de la Frontera",
  "Calle Honda, Jerez de la Frontera",
  "Calle Consistorio, Jerez de la Frontera",
  "Calle Eguilaz, Jerez de la Frontera",
  "Plaza de la Encarnación, Jerez de la Frontera",
  "Calle Arcos, Jerez de la Frontera",
  "Calle Sevilla, Jerez de la Frontera",
  "Avenida Álvaro Domecq, Jerez de la Frontera",
  "Rotonda de los Casinos, Jerez de la Frontera",
  "Plaza del Progreso, Jerez de la Frontera",
  "Calle Latorre, Jerez de la Frontera",
  "Calle Caballeros, Jerez de la Frontera",
  "Plaza de la Compañía, Jerez de la Frontera",
];

const UA = "carrera-oficial-jerez/0.1 (proyecto ciudadano sin animo de lucro)";
const results = {};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const q of QUERIES) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "es");
  url.searchParams.set("viewbox", "-6.22,36.72,-6.04,36.62");
  url.searchParams.set("bounded", "1");
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.length > 0) {
      results[q] = {
        lat: Number(Number(data[0].lat).toFixed(6)),
        lon: Number(Number(data[0].lon).toFixed(6)),
        label: data[0].display_name,
      };
      console.log(`OK   ${q} -> ${results[q].lat}, ${results[q].lon}`);
    } else {
      console.log(`MISS ${q}`);
    }
  } catch (err) {
    console.log(`ERR  ${q}: ${err.message}`);
  }
  await sleep(1100);
}

writeFileSync(new URL("./_geo.json", import.meta.url), JSON.stringify(results, null, 2));
console.log(`\nGuardados ${Object.keys(results).length}/${QUERIES.length} puntos en scripts/_geo.json`);
