/**
 * Ajustes de la aplicación almacenados en PGlite y editables desde `/admin`.
 *
 * Se consultan en cada petición: PGlite es local y la tabla es diminuta, y así
 * el cambio del panel se aplica al mapa y a las rutas sin esperar cachés.
 */

import { eq } from "drizzle-orm";
import { getDb } from "./client";
import { ajustes, auditoria } from "./schema";
import { MARGEN_CORTE_MIN, normalizarMargenCorte } from "@/lib/config/cortes";

export interface AjustesApp {
  margenCorteMin: number;
}

const CLAVE = "cortes";

/**
 * Caché corta en memoria. Se consulta en cada petición del mapa y de rutas; sin
 * ella, cada revalidación del ETag golpea PGlite. Se invalida al guardar desde
 * el panel, así que el cambio sigue siendo inmediato.
 */
const TTL_MS = 30_000;
let cache: { valor: AjustesApp; at: number } | null = null;

export function invalidarAjustes(): void {
  cache = null;
}

export async function getAjustes(): Promise<AjustesApp> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.valor;
  try {
    const db = await getDb();
    const filas = await db
      .select({ valor: ajustes.valor })
      .from(ajustes)
      .where(eq(ajustes.clave, CLAVE))
      .limit(1);
    const guardado = filas[0]?.valor as Partial<AjustesApp> | undefined;
    const valor: AjustesApp = {
      margenCorteMin: normalizarMargenCorte(guardado?.margenCorteMin, MARGEN_CORTE_MIN),
    };
    cache = { valor, at: Date.now() };
    return valor;
  } catch {
    // Sin base de datos (build, primer arranque o error) se usa el valor de
    // entorno. No se cachea el fallo para reintentar en la siguiente petición.
    return { margenCorteMin: MARGEN_CORTE_MIN };
  }
}

export async function setAjustes(valor: AjustesApp, actor: string): Promise<AjustesApp> {
  const normalizado: AjustesApp = {
    margenCorteMin: normalizarMargenCorte(valor.margenCorteMin, MARGEN_CORTE_MIN),
  };
  const db = await getDb();
  const anteriores = await db
    .select({ valor: ajustes.valor })
    .from(ajustes)
    .where(eq(ajustes.clave, CLAVE))
    .limit(1);

  await db
    .insert(ajustes)
    .values({
      clave: CLAVE,
      valor: { ...normalizado },
      updatedBy: actor,
    })
    .onConflictDoUpdate({
      target: ajustes.clave,
      set: {
        valor: { ...normalizado },
        updatedAt: new Date(),
        updatedBy: actor,
      },
    });

  await db.insert(auditoria).values({
    id: crypto.randomUUID(),
    actor,
    accion: "ajustes",
    entidad: "ajustes",
    entidadId: CLAVE,
    antes: anteriores[0]?.valor ?? null,
    despues: normalizado,
  });

  invalidarAjustes();
  return normalizado;
}
