import { and, eq, inArray, lt } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { envios, suscripciones } from "@/lib/db/schema";

export interface PushSubscriptionData {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface GuardarSuscripcionInput {
  subscription: PushSubscriptionData;
  favoritos: string[];
  leadMinutes: number;
  quietHours?: string | null;
}

export interface SuscripcionGuardada {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  cofradias: string[];
  leadMinutes: number;
  quietHours: string | null;
}

export async function guardarSuscripcion({
  subscription,
  favoritos,
  leadMinutes,
  quietHours,
}: GuardarSuscripcionInput): Promise<void> {
  const db = await getDb();
  const existing = await db
    .select({ id: suscripciones.id })
    .from(suscripciones)
    .where(eq(suscripciones.endpoint, subscription.endpoint))
    .limit(1);

  if (existing[0]) {
    await db
      .update(suscripciones)
      .set({
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        cofradias: favoritos,
        leadMinutes,
        quietHours: quietHours ?? null,
      })
      .where(eq(suscripciones.endpoint, subscription.endpoint));
    return;
  }

  await db.insert(suscripciones).values({
    id: crypto.randomUUID(),
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    cofradias: favoritos,
    leadMinutes,
    quietHours: quietHours ?? null,
  });
}

export async function eliminarSuscripcion(endpoint: string): Promise<void> {
  const db = await getDb();
  await db.delete(suscripciones).where(eq(suscripciones.endpoint, endpoint));
}

export async function listarSuscripciones(): Promise<SuscripcionGuardada[]> {
  const db = await getDb();
  const rows = await db.select().from(suscripciones);
  return rows.map((row) => ({
    id: row.id,
    endpoint: row.endpoint,
    p256dh: row.p256dh,
    auth: row.auth,
    cofradias: row.cofradias ?? [],
    leadMinutes: row.leadMinutes,
    quietHours: row.quietHours,
  }));
}

/** Una sola suscripción por endpoint (la columna es UNIQUE): evita listar todo. */
export async function obtenerSuscripcionPorEndpoint(
  endpoint: string,
): Promise<SuscripcionGuardada | null> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(suscripciones)
    .where(eq(suscripciones.endpoint, endpoint))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    endpoint: row.endpoint,
    p256dh: row.p256dh,
    auth: row.auth,
    cofradias: row.cofradias ?? [],
    leadMinutes: row.leadMinutes,
    quietHours: row.quietHours,
  };
}

export async function yaEnviada(suscripcionId: string, notificacionId: string): Promise<boolean> {
  const db = await getDb();
  const rows = await db
    .select({ id: envios.id })
    .from(envios)
    .where(
      and(
        eq(envios.suscripcionId, suscripcionId),
        eq(envios.notificacionId, notificacionId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/**
 * Comprueba en bloque qué pares (suscripción, notificación) ya se enviaron.
 * Evita una consulta por aviso y por suscriptor en cada pasada del planificador.
 * El id de `envios` ya es `${suscripcionId}:${notificacionId}`.
 */
export async function enviosExistentes(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const db = await getDb();
  const encontrados = new Set<string>();
  const TAMANO_LOTE = 500;
  for (let i = 0; i < ids.length; i += TAMANO_LOTE) {
    const filas = await db
      .select({ id: envios.id })
      .from(envios)
      .where(inArray(envios.id, ids.slice(i, i + TAMANO_LOTE)));
    for (const fila of filas) encontrados.add(fila.id);
  }
  return encontrados;
}

export async function marcarEnviada(suscripcionId: string, notificacionId: string): Promise<void> {
  const db = await getDb();
  await db
    .insert(envios)
    .values({
      id: `${suscripcionId}:${notificacionId}`,
      suscripcionId,
      notificacionId,
    })
    .onConflictDoNothing();
}

/** Limpia el histórico de envíos para que no crezca sin límite. */
export async function limpiarEnviosAntiguos(dias = 14): Promise<void> {
  const db = await getDb();
  const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  await db.delete(envios).where(lt(envios.enviadoAt, limite));
}
