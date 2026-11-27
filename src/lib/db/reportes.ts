import { and, desc, eq, gte } from "drizzle-orm";
import type { EstadoReporte, ReporteCiudadano, TipoReporte } from "@/lib/types";
import { getDb } from "./client";
import { reportes } from "./schema";

interface FilaReporte {
  id: string;
  tipo: string;
  descripcion: string;
  lat: number | null;
  lon: number | null;
  puntoId: string | null;
  cofradiaSlug: string | null;
  estado: string;
  creadoEn: Date;
  moderadoPor: string | null;
  moderadoEn: Date | null;
}

function mapear(fila: FilaReporte): ReporteCiudadano {
  return {
    id: fila.id,
    tipo: fila.tipo as TipoReporte,
    descripcion: fila.descripcion,
    lat: fila.lat,
    lon: fila.lon,
    puntoId: fila.puntoId,
    cofradiaSlug: fila.cofradiaSlug,
    estado: fila.estado as EstadoReporte,
    creadoEn: fila.creadoEn.toISOString(),
    moderadoPor: fila.moderadoPor,
    moderadoEn: fila.moderadoEn?.toISOString() ?? null,
  };
}

export interface NuevoReporte {
  tipo: TipoReporte;
  descripcion: string;
  lat?: number | null;
  lon?: number | null;
  puntoId?: string | null;
  cofradiaSlug?: string | null;
}

export async function crearReporte(datos: NuevoReporte): Promise<ReporteCiudadano> {
  const db = await getDb();
  const fila = {
    id: crypto.randomUUID(),
    tipo: datos.tipo,
    descripcion: datos.descripcion,
    lat: datos.lat ?? null,
    lon: datos.lon ?? null,
    puntoId: datos.puntoId ?? null,
    cofradiaSlug: datos.cofradiaSlug ?? null,
    estado: "pendiente",
  };
  await db.insert(reportes).values(fila);
  return {
    ...fila,
    estado: "pendiente",
    creadoEn: new Date().toISOString(),
    moderadoPor: null,
    moderadoEn: null,
  };
}

/** Avisos aprobados recientes, los más nuevos primero. */
export async function listarReportesAprobados(
  desde: Date,
  limite = 50,
): Promise<ReporteCiudadano[]> {
  const db = await getDb();
  const filas = await db
    .select()
    .from(reportes)
    .where(and(eq(reportes.estado, "aprobado"), gte(reportes.creadoEn, desde)))
    .orderBy(desc(reportes.creadoEn))
    .limit(Math.min(100, Math.max(1, limite)));
  return filas.map(mapear);
}

/** Todos los avisos desde una fecha, para los agregados del panel. */
export async function listarReportesDesde(
  desde: Date,
  limite = 500,
): Promise<ReporteCiudadano[]> {
  const db = await getDb();
  const filas = await db
    .select()
    .from(reportes)
    .where(gte(reportes.creadoEn, desde))
    .orderBy(desc(reportes.creadoEn))
    .limit(Math.min(1000, Math.max(1, limite)));
  return filas.map(mapear);
}

export async function listarReportesPendientes(limite = 100): Promise<ReporteCiudadano[]> {
  const db = await getDb();
  const filas = await db
    .select()
    .from(reportes)
    .where(eq(reportes.estado, "pendiente"))
    .orderBy(desc(reportes.creadoEn))
    .limit(Math.min(200, Math.max(1, limite)));
  return filas.map(mapear);
}

export async function listarReportesModerados(limite = 40): Promise<ReporteCiudadano[]> {
  const db = await getDb();
  const filas = await db
    .select()
    .from(reportes)
    .where(eq(reportes.estado, "rechazado"))
    .orderBy(desc(reportes.moderadoEn))
    .limit(Math.min(100, Math.max(1, limite)));
  return filas.map(mapear);
}

export async function contarReportesPendientes(): Promise<number> {
  const db = await getDb();
  const filas = await db
    .select({ id: reportes.id })
    .from(reportes)
    .where(eq(reportes.estado, "pendiente"));
  return filas.length;
}

export async function moderarReporte(
  id: string,
  estado: Extract<EstadoReporte, "aprobado" | "rechazado">,
  actor: string,
): Promise<boolean> {
  const db = await getDb();
  const filas = await db
    .update(reportes)
    .set({ estado, moderadoPor: actor, moderadoEn: new Date() })
    .where(eq(reportes.id, id))
    .returning({ id: reportes.id });
  return filas.length > 0;
}
