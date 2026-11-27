/**
 * Sincroniza la base de datos del panel (PGlite) con el `cofradias.ts`
 * generado. Útil después de `npm run datos` para que el panel vea los nuevos
 * trazados KML.
 *
 * Solo reemplaza/actualiza las cofradías; conserva publicaciones y auditoría.
 * ATENCIÓN: sobrescribe los cambios que el administrador haya guardado en la
 * base de datos. Úsalo antes de empezar a editar o después de un pipeline.
 *
 * Uso: npm run datos:seed-admin
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TS = path.join(ROOT, "src", "lib", "data", "cofradias.ts");
const DATA_DIR = process.env.PGLITE_DATA_DIR ?? path.join(ROOT, ".data", "pglite");

const source = fs.readFileSync(TS, "utf8");
const match = source.match(/export const COFRADIAS: Cofradia\[\] = (\[[\s\S]*\]);/);
if (!match) throw new Error("No se pudo leer COFRADIAS desde cofradias.ts");
const cofradias = JSON.parse(match[1]);

fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
const client = new PGlite(DATA_DIR);

await client.exec(`
CREATE TABLE IF NOT EXISTS cofradias (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  nombre text NOT NULL,
  nombre_corto text NOT NULL,
  dia text NOT NULL,
  templo text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);
CREATE INDEX IF NOT EXISTS cofradias_dia_idx ON cofradias (dia);
`);

for (const cofradia of cofradias) {
  await client.query(
    `INSERT INTO cofradias (id, slug, nombre, nombre_corto, dia, templo, data, updated_at, updated_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, now(), 'seed')
     ON CONFLICT (id) DO UPDATE SET
       slug = EXCLUDED.slug,
       nombre = EXCLUDED.nombre,
       nombre_corto = EXCLUDED.nombre_corto,
       dia = EXCLUDED.dia,
       templo = EXCLUDED.templo,
       data = EXCLUDED.data,
       updated_at = now(),
       updated_by = 'seed'`,
    [
      cofradia.id,
      cofradia.slug,
      cofradia.nombre,
      cofradia.nombreCorto,
      cofradia.dia,
      cofradia.templo,
      JSON.stringify(cofradia),
    ],
  );
}

await client.close();
console.log(`Panel sincronizado: ${cofradias.length} cofradías en ${DATA_DIR}`);
