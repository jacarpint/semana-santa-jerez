import { asc, desc, eq, notInArray } from "drizzle-orm";
import { COFRADIAS } from "@/lib/data/cofradias";
import type { Cofradia } from "@/lib/types";
import { getDb } from "./client";
import { auditoria, cofradias, publicaciones } from "./schema";

let seeded: Promise<void> | null = null;

/** Carga las 46 fichas generadas en PGlite la primera vez que se abre el panel. */
async function ensureSeed(): Promise<void> {
  if (!seeded) {
    seeded = (async () => {
      const db = await getDb();
      const existing = await db.select({ id: cofradias.id }).from(cofradias).limit(1);
      if (existing.length > 0) return;
      await db.insert(cofradias).values(
        COFRADIAS.map((cofradia) => ({
          id: cofradia.id,
          slug: cofradia.slug,
          nombre: cofradia.nombre,
          nombreCorto: cofradia.nombreCorto,
          dia: cofradia.dia,
          templo: cofradia.templo,
          data: cofradia,
          updatedBy: "seed",
        })),
      );
    })().catch((error) => {
      seeded = null;
      throw error;
    });
  }
  await seeded;
}

export async function listCofradias(): Promise<Cofradia[]> {
  await ensureSeed();
  const db = await getDb();
  const rows = await db
    .select({ data: cofradias.data })
    .from(cofradias)
    .orderBy(asc(cofradias.dia), asc(cofradias.nombreCorto));
  return rows.map((row) => row.data);
}

export async function getCofradiaBySlug(slug: string): Promise<Cofradia | null> {
  await ensureSeed();
  const db = await getDb();
  const rows = await db
    .select({ data: cofradias.data })
    .from(cofradias)
    .where(eq(cofradias.slug, slug))
    .limit(1);
  return rows[0]?.data ?? null;
}

export interface AuditEntry {
  actor: string;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  antes?: unknown;
  despues?: unknown;
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  const db = await getDb();
  await db.insert(auditoria).values({
    id: crypto.randomUUID(),
    actor: entry.actor,
    accion: entry.accion,
    entidad: entry.entidad,
    entidadId: entry.entidadId ?? null,
    antes: entry.antes ?? null,
    despues: entry.despues ?? null,
  });
}

export async function saveCofradia(
  slug: string,
  data: Cofradia,
  actor: string,
  accion = "editar",
): Promise<Cofradia> {
  await ensureSeed();
  const db = await getDb();
  const previous = await getCofradiaBySlug(slug);
  if (!previous) throw new Error(`No existe la cofradía ${slug}`);

  await db
    .update(cofradias)
    .set({
      nombre: data.nombre,
      nombreCorto: data.nombreCorto,
      dia: data.dia,
      templo: data.templo,
      data,
      updatedAt: new Date(),
      updatedBy: actor,
    })
    .where(eq(cofradias.slug, slug));

  await logAudit({
    actor,
    accion,
    entidad: "cofradia",
    entidadId: slug,
    antes: { horario: previous.horario, controles: previous.controles },
    despues: { horario: data.horario, controles: data.controles },
  });

  return data;
}

/**
 * Sustituye el borrador completo del panel por un dataset ya publicado.
 *
 * Se usa al restaurar una versión: la app pasa a servir la versión antigua y el
 * borrador se alinea con ella, de modo que una edición posterior no recupere
 * sin querer los cambios que se acaban de descartar. Las cofradías que ya no
 * estén en el dataset se eliminan del borrador.
 */
export async function reemplazarCofradias(
  datos: Cofradia[],
  actor: string,
): Promise<number> {
  await ensureSeed();
  const db = await getDb();
  const ahora = new Date();
  const slugs = datos.map((cofradia) => cofradia.slug);

  await db.transaction(async (tx) => {
    for (const cofradia of datos) {
      const valores = {
        id: cofradia.id,
        slug: cofradia.slug,
        nombre: cofradia.nombre,
        nombreCorto: cofradia.nombreCorto,
        dia: cofradia.dia,
        templo: cofradia.templo,
        data: cofradia,
        updatedAt: ahora,
        updatedBy: actor,
      };
      await tx
        .insert(cofradias)
        .values(valores)
        .onConflictDoUpdate({
          target: cofradias.slug,
          set: {
            nombre: valores.nombre,
            nombreCorto: valores.nombreCorto,
            dia: valores.dia,
            templo: valores.templo,
            data: valores.data,
            updatedAt: valores.updatedAt,
            updatedBy: valores.updatedBy,
          },
        });
    }
    if (slugs.length > 0) {
      await tx.delete(cofradias).where(notInArray(cofradias.slug, slugs));
    }
  });

  await logAudit({
    actor,
    accion: "restaurar-borrador",
    entidad: "temporada",
    despues: { cofradias: datos.length },
  });

  return datos.length;
}

export async function getUltimaPublicacion() {
  const db = await getDb();
  const rows = await db
    .select({
      version: publicaciones.version,
      createdAt: publicaciones.createdAt,
      createdBy: publicaciones.createdBy,
      nota: publicaciones.nota,
    })
    .from(publicaciones)
    .orderBy(desc(publicaciones.version))
    .limit(1);
  return rows[0] ?? null;
}
