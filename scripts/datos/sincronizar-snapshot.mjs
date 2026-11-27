/**
 * Sincroniza el snapshot publicado (`latest.json`) con el dataset generado.
 *
 * Tras regenerar `cofradias.ts` (por ejemplo para corregir la asignación de
 * horarios), el snapshot servido en producción sigue con los datos antiguos.
 * Este script copia el array completo manteniendo la versión y la fecha de
 * publicación. Se puede ejecutar las veces que haga falta.
 *
 * Uso: node scripts/datos/sincronizar-snapshot.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rutaTs = path.join(raiz, "src/lib/data/cofradias.ts");
const rutaLatest = path.join(raiz, "public/data/temporada/2027/latest.json");

const texto = fs.readFileSync(rutaTs, "utf8");
const cofradias = JSON.parse(
  texto.match(/export const COFRADIAS: Cofradia\[\] = (\[[\s\S]*\]);/)[1],
);

if (!fs.existsSync(rutaLatest)) {
  console.log("No hay snapshot publicado; nada que sincronizar.");
  process.exit(0);
}

const publicado = JSON.parse(fs.readFileSync(rutaLatest, "utf8"));
publicado.cofradias = cofradias;
fs.writeFileSync(rutaLatest, `${JSON.stringify(publicado, null, 2)}\n`, "utf8");
console.log(`Snapshot sincronizado: ${cofradias.length} cofradías.`);
