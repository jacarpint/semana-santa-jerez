import fs from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Base y snapshot aparte: la salud no debe depender del estado del panel.
process.env.PGLITE_DATA_DIR = ".data/pglite-salud-test";
process.env.CARRERA_DATA_DIR = ".data/temporada-salud-test";

const BLOQUEO = path.resolve(".data/salud-bloqueo");

interface GlobalDb {
  __carreraPglite?: unknown;
  __carreraDb?: unknown;
  __carreraSchemaReady?: unknown;
}

/**
 * `client.ts` guarda la instancia en `globalThis` para sobrevivir a las
 * recargas de módulos. En el test hay que olvidarla para poder simular otra
 * base (y otra ruta de datos) con `vi.resetModules()`.
 */
function olvidarBaseDeDatos(): void {
  const globalDb = globalThis as GlobalDb;
  delete globalDb.__carreraPglite;
  delete globalDb.__carreraDb;
  delete globalDb.__carreraSchemaReady;
}

interface Entorno {
  PUSH_ENABLED?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}

let entorno: Entorno;

beforeAll(() => {
  // Estos tests comprueban el caso por defecto (push desactivado).
  entorno = {
    PUSH_ENABLED: process.env.PUSH_ENABLED,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  };
  delete process.env.PUSH_ENABLED;
  delete process.env.VAPID_PUBLIC_KEY;
  delete process.env.VAPID_PRIVATE_KEY;
  olvidarBaseDeDatos();
});

afterAll(async () => {
  for (const [clave, valor] of Object.entries(entorno)) {
    if (valor === undefined) delete process.env[clave];
    else process.env[clave] = valor;
  }
  await fs.rm(BLOQUEO, { force: true });
});

describe("GET /api/salud", () => {
  it("responde 200 sin cachear cuando base, esquema y snapshot están en orden", async () => {
    const { GET } = await import("../../app/api/salud/route");
    const res = await GET();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const datos = (await res.json()) as {
      ok: boolean;
      problemas: string[];
      baseDeDatos: { ok: boolean; esquemaListo: boolean; tablasFaltantes: string[] };
      temporada: {
        source: string;
        version: number | null;
        latest: { existe: boolean };
      };
      push: { habilitado: boolean; vapidConfigurado: boolean; ultimaEjecucion: null };
    };
    expect(datos.ok).toBe(true);
    expect(datos.problemas).toEqual([]);
    expect(datos.baseDeDatos.ok).toBe(true);
    expect(datos.baseDeDatos.esquemaListo).toBe(true);
    expect(datos.baseDeDatos.tablasFaltantes).toEqual([]);
    // Sin snapshot publicado la app sirve la semilla: es un estado válido.
    expect(datos.temporada.source).toBe("demo");
    expect(datos.temporada.version).toBeNull();
    expect(datos.temporada.latest.existe).toBe(false);
    expect(datos.push.habilitado).toBe(false);
    expect(datos.push.ultimaEjecucion).toBeNull();
  });

  it("responde 503 si PGlite no puede abrir su directorio", async () => {
    vi.resetModules();
    olvidarBaseDeDatos();

    // Un fichero donde PGlite espera un directorio: `client.ts` falla al
    // crear el directorio padre y `getDb()` rechaza.
    await fs.mkdir(path.dirname(BLOQUEO), { recursive: true });
    await fs.rm(BLOQUEO, { force: true });
    await fs.writeFile(BLOQUEO, "no es un directorio", "utf8");

    const anterior = process.env.PGLITE_DATA_DIR;
    process.env.PGLITE_DATA_DIR = path.join(BLOQUEO, "pglite");
    try {
      const { GET } = await import("../../app/api/salud/route");
      const res = await GET();

      expect(res.status).toBe(503);
      expect(res.headers.get("cache-control")).toBe("no-store");

      const datos = (await res.json()) as {
        ok: boolean;
        problemas: string[];
        baseDeDatos: { ok: boolean; codigo: string | null };
      };
      expect(datos.ok).toBe(false);
      expect(datos.baseDeDatos.ok).toBe(false);
      expect(datos.baseDeDatos.codigo).toBeTruthy();
      expect(datos.problemas.some((problema) => /base de datos/i.test(problema))).toBe(true);
    } finally {
      if (anterior === undefined) delete process.env.PGLITE_DATA_DIR;
      else process.env.PGLITE_DATA_DIR = anterior;
      await fs.rm(BLOQUEO, { force: true });
      olvidarBaseDeDatos();
      vi.resetModules();
    }
  });
});
