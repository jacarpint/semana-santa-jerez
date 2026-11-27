import { desc, eq, sql } from "drizzle-orm";
import type { Cofradia } from "@/lib/types";
import { getDb } from "./client";
import { publicaciones } from "./schema";

/** Versión publicada sin el payload completo (que pesa ~1 MB). */
export interface PublicacionResumen {
  version: number;
  createdAt: string;
  createdBy: string;
  nota: string | null;
  cofradias: number;
}

export interface PublicacionCompleta extends PublicacionResumen {
  payload: Cofradia[];
}

const MAXIMO = 100;

/** Últimas publicaciones, de la más reciente a la más antigua. */
export async function listarPublicaciones(limite = 20): Promise<PublicacionResumen[]> {
  const db = await getDb();
  const filas = await db
    .select({
      version: publicaciones.version,
      createdAt: publicaciones.createdAt,
      createdBy: publicaciones.createdBy,
      nota: publicaciones.nota,
      cofradias: sql<number>`jsonb_array_length(${publicaciones.payload})`.as("cofradias"),
    })
    .from(publicaciones)
    .orderBy(desc(publicaciones.version))
    .limit(Math.min(MAXIMO, Math.max(1, Math.round(limite))));

  return filas.map((fila) => ({
    version: fila.version,
    createdAt: fila.createdAt.toISOString(),
    createdBy: fila.createdBy,
    nota: fila.nota,
    cofradias: Number(fila.cofradias),
  }));
}

/** Una publicación concreta con su dataset completo. */
export async function obtenerPublicacion(
  version: number,
): Promise<PublicacionCompleta | null> {
  if (!Number.isInteger(version) || version < 1) return null;
  const db = await getDb();
  const filas = await db
    .select()
    .from(publicaciones)
    .where(eq(publicaciones.version, version))
    .limit(1);
  const fila = filas[0];
  if (!fila) return null;
  return {
    version: fila.version,
    createdAt: fila.createdAt.toISOString(),
    createdBy: fila.createdBy,
    nota: fila.nota,
    cofradias: Array.isArray(fila.payload) ? fila.payload.length : 0,
    payload: fila.payload,
  };
}
