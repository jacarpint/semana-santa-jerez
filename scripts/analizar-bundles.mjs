/**
 * Informe sencillo del peso del bundle cliente sin añadir dependencias.
 * Ejecutar después de `npm run build`.
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = process.cwd();
const CHUNKS = join(RAIZ, ".next", "static", "chunks");

function archivos(directorio) {
  return readdirSync(directorio, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(directorio, entrada.name);
    return entrada.isDirectory() ? archivos(ruta) : [ruta];
  });
}

let listado;
try {
  listado = archivos(CHUNKS)
    .filter((ruta) => ruta.endsWith(".js"))
    .map((ruta) => ({ ruta: relative(RAIZ, ruta), bytes: statSync(ruta).size }))
    .sort((a, b) => b.bytes - a.bytes);
} catch {
  console.error("No hay chunks en .next/static/chunks. Ejecuta npm run build primero.");
  process.exit(1);
}

const total = listado.reduce((suma,item) => suma + item.bytes, 0);
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

console.log(`Chunks JS: ${listado.length} · total ${kb(total)}`);
console.log("\nLos 15 más grandes:");
for (const item of listado.slice(0, 15)) {
  console.log(`${kb(item.bytes).padStart(10)}  ${item.ruta}`);
}

const umbral = 300 * 1024;
const grandes = listado.filter((item) => item.bytes > umbral);
if (grandes.length > 0) {
  console.log(
    `\n${grandes.length} chunk(s) por encima de 300 KB. En esta app suelen ser MapLibre y three.js,`,
  );
  console.log("que se cargan en diferido solo en /mapa; comprobar que siguen siendo dinámicos.");
}
