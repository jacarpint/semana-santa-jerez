import { and, count, desc, eq, type SQL } from "drizzle-orm";
import { getDb } from "./client";
import { auditoria } from "./schema";

/** Entrada del registro de auditoría, lista para la interfaz. */
export interface EntradaAuditoria {
  id: string;
  actor: string;
  accion: string;
  entidad: string;
  entidadId: string | null;
  antes: unknown;
  despues: unknown;
  createdAt: string;
}

export interface FiltrosAuditoria {
  accion?: string;
  entidad?: string;
  pagina?: number;
  porPagina?: number;
}

export interface PaginaAuditoria {
  entradas: EntradaAuditoria[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}

const POR_PAGINA_DEFECTO = 50;
const POR_PAGINA_MAX = 100;

/** Últimas entradas de auditoría, con filtros y paginación. */
export async function listarAuditoria(
  filtros: FiltrosAuditoria = {},
): Promise<PaginaAuditoria> {
  const db = await getDb();
  const porPagina = Math.min(
    POR_PAGINA_MAX,
    Math.max(1, Math.round(filtros.porPagina ?? POR_PAGINA_DEFECTO)),
  );

  const condiciones: SQL[] = [];
  if (filtros.accion) condiciones.push(eq(auditoria.accion, filtros.accion));
  if (filtros.entidad) condiciones.push(eq(auditoria.entidad, filtros.entidad));
  const where = condiciones.length > 0 ? and(...condiciones) : undefined;

  const totalFilas = await db.select({ total: count() }).from(auditoria).where(where);
  const total = Number(totalFilas[0]?.total ?? 0);
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(totalPaginas, Math.max(1, Math.round(filtros.pagina ?? 1)));

  const filas = await db
    .select()
    .from(auditoria)
    .where(where)
    .orderBy(desc(auditoria.createdAt))
    .limit(porPagina)
    .offset((pagina - 1) * porPagina);

  return {
    entradas: filas.map((fila) => ({
      id: fila.id,
      actor: fila.actor,
      accion: fila.accion,
      entidad: fila.entidad,
      entidadId: fila.entidadId,
      antes: fila.antes,
      despues: fila.despues,
      createdAt: fila.createdAt.toISOString(),
    })),
    total,
    pagina,
    porPagina,
    totalPaginas,
  };
}

/** Acciones y entidades distintas presentes en el registro, para los filtros. */
export async function opcionesAuditoria(): Promise<{
  acciones: string[];
  entidades: string[];
}> {
  const db = await getDb();
  const acciones = await db
    .selectDistinct({ valor: auditoria.accion })
    .from(auditoria)
    .orderBy(auditoria.accion);
  const entidades = await db
    .selectDistinct({ valor: auditoria.entidad })
    .from(auditoria)
    .orderBy(auditoria.entidad);
  return {
    acciones: acciones.map((fila) => fila.valor),
    entidades: entidades.map((fila) => fila.valor),
  };
}
