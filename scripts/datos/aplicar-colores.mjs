/**
 * Aplica los colores reales documentados al dataset ya generado y al snapshot
 * publicado, sin reconstruir ni borrar el historial de versiones.
 *
 * Uso: node scripts/datos/aplicar-colores.mjs
 * Es idempotente: se puede ejecutar las veces que haga falta.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const colores = JSON.parse(
  fs.readFileSync(path.join(raiz, "src/lib/data/colores-reales.json"), "utf8"),
);

function coloresDe(slug) {
  const entrada = colores[slug];
  if (!entrada || entrada.sinFuente) return null;
  return { tunica: entrada.tunica, capirote: entrada.capirote, acento: entrada.acento };
}

// 1. Dataset compilado (fallback cuando no hay snapshot publicado).
const rutaTs = path.join(raiz, "src/lib/data/cofradias.ts");
const texto = fs.readFileSync(rutaTs, "utf8");
const marcador = "export const COFRADIAS: Cofradia[] = ";
const inicio = texto.indexOf(marcador) + marcador.length;
const fin = texto.indexOf("\n\nconst BY_SLUG", inicio);
if (inicio < marcador.length || fin < 0) throw new Error("No se encontró el array COFRADIAS");
const genomic = texto.slice(inicio, fin).trim().replace(/;$/, "");
const cofradias = JSON.parse(genomic);
let cambiadas = 0;
for (const cofradia of cofradias) {
  const nuevo = coloresDe(cofradia.slug);
  if (!nuevo) continue;
  if (JSON.stringify(cofradia.colores) !== JSON.stringify(nuevo)) cambiadas++;
  cofradia.colores = nuevo;
}
fs.writeFileSync(
  rutaTs,
  texto.slice(0, inicio) + `${JSON.stringify(cofradias)};` + texto.slice(fin),
  "utf8",
);

// 2. Snapshot servido en producción (tiene prioridad sobre el dataset).
const rutaLatest = path.join(raiz, "public/data/temporada/2027/latest.json");
if (fs.existsSync(rutaLatest)) {
  const publicado = JSON.parse(fs.readFileSync(rutaLatest, "utf8"));
  if (Array.isArray(publicado.cofradias)) {
    for (const cofradia of publicado.cofradias) {
      const nuevo = coloresDe(cofradia.slug);
      if (nuevo) cofradia.colores = nuevo;
    }
    fs.writeFileSync(rutaLatest, `${JSON.stringify(publicado, null, 2)}\n`, "utf8");
  }
}

console.log(`Colores reales aplicados: ${cambiadas} cofradías actualizadas en el dataset.`);
