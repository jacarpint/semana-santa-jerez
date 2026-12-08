import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { SCHEMA_SQL } from "./schema-sql";
import * as schema from "./schema";

type Db = ReturnType<typeof createDb>["db"];

type GlobalDb = typeof globalThis & {
  __carreraPglite?: PGlite;
  __carreraDb?: Db;
  __carreraSchemaReady?: Promise<void>;
};

const globalDb = globalThis as GlobalDb;

function createDb() {
  // En Vercel el filesystem del proyecto es de solo lectura: la base de datos
  // efímera (suscripciones push, reportes) vive en /tmp mientras dure la
  // instancia. El panel de administración se excluye del build de Vercel.
  const dataDir =
    process.env.PGLITE_DATA_DIR ??
    (process.env.VERCEL ? "/tmp/pglite" : ".data/pglite");
  // PGlite no crea el directorio padre. En un volumen persistente ya existirá;
  // en desarrollo nos aseguramos de que `.data/` esté creado.
  if (!dataDir.includes("://")) {
    fs.mkdirSync(path.dirname(path.resolve(/* turbopackIgnore: true */ dataDir)), {
      recursive: true,
    });
  }
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  return { client, db };
}

/**
 * PGlite se crea de forma perezosa: importar el módulo (por ejemplo, durante
 * `next build`) no debe arrancar el WASM ni abrir el fichero de datos. Solo se
 * inicializa cuando una página o acción llama realmente a `getDb()`.
 */
function getInstance(): { client: PGlite; db: Db } {
  if (globalDb.__carreraPglite && globalDb.__carreraDb) {
    return { client: globalDb.__carreraPglite, db: globalDb.__carreraDb };
  }
  const instance = createDb();
  globalDb.__carreraPglite = instance.client;
  globalDb.__carreraDb = instance.db;
  return instance;
}

/**
 * Devuelve la base de datos y garantiza que las tablas existen.
 *
 * PGlite es un Postgres embebido: el fichero vive en `PGLITE_DATA_DIR`. En
 * producción hay que apuntarlo a un volumen persistente (VPS/Fly.io), no a un
 * sistema de ficheros efímero.
 */
export async function getDb(): Promise<Db> {
  const instance = getInstance();
  if (!globalDb.__carreraSchemaReady) {
    globalDb.__carreraSchemaReady = instance.client
      .exec(SCHEMA_SQL)
      .then(() => undefined)
      .catch((error) => {
        // Un fallo transitorio de DDL/IO no debe envenenar el proceso: se
        // limpia la promesa para que la siguiente petición reintente.
        globalDb.__carreraSchemaReady = undefined;
        throw error;
      });
  }
  await globalDb.__carreraSchemaReady;
  return instance.db;
}

export type { Db };
