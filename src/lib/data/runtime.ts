/**
 * Datos publicados en tiempo de ejecución.
 *
 * El panel escribe `public/data/temporada/2027/latest.json` al publicar. Este
 * módulo lo lee en servidor con una caché corta; si no existe o no valida,
 * usa el dataset generado en `cofradias.ts` como respaldo.
 *
 * Así los cambios del panel se ven sin reconstruir la app en las páginas y
 * APIs que ya usan este proveedor. Los datos de archivo (KML de 2026) siguen
 * usando el dataset compilado.
 */

import fs from "node:fs/promises";
import type { Cofradia, DayId } from "../types";
import { COFRADIA_DAYS, COFRADIAS } from "./cofradias";
import { latestFile } from "./paths";
import { cofradiaSchema } from "./schema";
import { resolverAlias } from "../slug-alias";

export { resolverAlias } from "../slug-alias";

export interface RuntimeInfo {
  source: "published" | "demo";
  version: number | null;
  publishedAt: string | null;
}

interface CacheEntry {
  cofradias: Cofradia[];
  info: RuntimeInfo;
  /** Slugs antiguos → slug actual, generado al publicar. */
  aliases: Readonly<Record<string, string>>;
  at: number;
}

const TTL_MS = 5_000;

let cache: CacheEntry | null = null;

/** Fuerza a releer `latest.json` en la siguiente petición. */
export function invalidarDatosRuntime(): void {
  cache = null;
}

function demoEntry(): CacheEntry {
  return {
    cofradias: COFRADIAS,
    info: { source: "demo", version: null, publishedAt: null },
    aliases: {},
    at: Date.now(),
  };
}

async function leerPublicado(): Promise<CacheEntry | null> {
  try {
    const texto = await fs.readFile(/* turbopackIgnore: true */ latestFile(), "utf8");
    const parsed = JSON.parse(texto) as {
      version?: unknown;
      publishedAt?: unknown;
      cofradias?: unknown;
      aliases?: unknown;
    };
    if (!Array.isArray(parsed.cofradias) || parsed.cofradias.length === 0) return null;

    const cofradias: Cofradia[] = [];
    for (const item of parsed.cofradias) {
      const resultado = cofradiaSchema.safeParse(item);
      if (!resultado.success) return null;
      cofradias.push(resultado.data as Cofradia);
    }

    const aliases: Record<string, string> = {};
    if (parsed.aliases && typeof parsed.aliases === "object" && !Array.isArray(parsed.aliases)) {
      for (const [anterior, actual] of Object.entries(parsed.aliases as Record<string, unknown>)) {
        if (anterior && typeof actual === "string" && actual) aliases[anterior] = actual;
      }
    }

    return {
      cofradias,
      info: {
        source: "published",
        version: typeof parsed.version === "number" ? parsed.version : null,
        publishedAt: typeof parsed.publishedAt === "string" ? parsed.publishedAt : null,
      },
      aliases,
      at: Date.now(),
    };
  } catch {
    return null;
  }
}

async function entrada(): Promise<CacheEntry> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  cache = (await leerPublicado()) ?? demoEntry();
  return cache;
}

export async function getCofradiasRuntime(): Promise<Cofradia[]> {
  return (await entrada()).cofradias;
}

export async function getRuntimeInfo(): Promise<RuntimeInfo> {
  return (await entrada()).info;
}

export async function getAliasesRuntime(): Promise<Readonly<Record<string, string>>> {
  return (await entrada()).aliases;
}

export async function getCofradiaRuntime(slugOrId: string): Promise<Cofradia | undefined> {
  const { cofradias, aliases } = await entrada();
  const slug = resolverAlias(aliases, slugOrId);
  return cofradias.find((c) => c.slug === slug || c.id === slug || c.slug === slugOrId || c.id === slugOrId);
}

export async function getCofradiasByDayRuntime(day: DayId): Promise<Cofradia[]> {
  const cofradias = await getCofradiasRuntime();
  return cofradias
    .filter((c) => c.dia === day)
    .sort((a, b) => a.horario.salida.localeCompare(b.horario.salida));
}

export async function getResumenSemanaRuntime() {
  const cofradias = await getCofradiasRuntime();
  return COFRADIA_DAYS.map((day) => {
    const delDia = cofradias.filter((c) => c.dia === day);
    return {
      day,
      cofradias: delDia.length,
      nazarenos: delDia.reduce((total, c) => total + c.nazarenos, 0),
      hermanos: delDia.reduce((total, c) => total + c.hermanos, 0),
    };
  });
}
