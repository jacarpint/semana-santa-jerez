import fs from "node:fs/promises";
import { desc } from "drizzle-orm";
import type { Cofradia } from "@/lib/types";
import { getDb } from "./client";
import { auditoria, publicaciones } from "./schema";
import { listCofradias, reemplazarCofradias } from "./cofradias";
import { obtenerPublicacion } from "./publicaciones";
import { invalidarDatosRuntime } from "@/lib/data/runtime";
import { dataDir, latestFile, versionFile } from "@/lib/data/paths";
import {
  normalizarControlesLegado,
  normalizarHorarioLegado,
} from "@/lib/horario-legado";

const YEAR = 2027;

/** Intentos para reservar versión si otra publicación se adelanta. */
const MAX_INTENTOS_VERSION = 5;

/**
 * Versiones `vN.json` que se conservan en disco. El historial completo sigue en
 * PGlite; estos ficheros solo existen para poder servirlos o depurarlos. Sin
 * poda, cada publicación deja ~1,1 MB para siempre.
 */
const RETENCION_VERSIONES = Math.max(
  5,
  Number(process.env.RETENCION_VERSIONES ?? 20) || 20,
);

/**
 * Guarda los slugs que han cambiado para que los enlaces ya compartidos,
 * impresos o guardados sigan resolviendo. Se empareja por `id` y, si no, por
 * el nombre completo de la hermandad: el slug es lo que cambia, no la entidad.
 */
export async function aliasesDePublicacionActual(
  nuevas: Cofradia[],
): Promise<Record<string, string>> {
  try {
    const texto = await fs.readFile(/* turbopackIgnore: true */ latestFile(), "utf8");
    const anterior = JSON.parse(texto) as {
      cofradias?: { slug?: unknown; id?: unknown; nombre?: unknown }[];
      aliases?: Record<string, string>;
    };
    const aliases: Record<string, string> = {};
    for (const [viejo, actual] of Object.entries(anterior.aliases ?? {})) {
      if (typeof actual === "string" && actual) aliases[viejo] = actual;
    }
    if (!Array.isArray(anterior.cofradias)) return aliases;

    const porId = new Map(nuevas.map((cofradia) => [cofradia.id, cofradia.slug]));
    const porNombre = new Map(nuevas.map((cofradia) => [cofradia.nombre, cofradia.slug]));
    const cambios: Record<string, string> = {};
    for (const vieja of anterior.cofradias) {
      if (typeof vieja.slug !== "string") continue;
      const destino =
        (typeof vieja.id === "string" ? porId.get(vieja.id) : undefined) ??
        (typeof vieja.nombre === "string" ? porNombre.get(vieja.nombre) : undefined);
      if (destino && destino !== vieja.slug) cambios[vieja.slug] = destino;
    }

    // Un alias anterior puede apuntar a un slug que acaba de cambiar: se
    // reescribe para que todos los enlaces lleguen directamente al actual.
    for (const [viejo, actual] of Object.entries({ ...aliases, ...cambios })) {
      let destino = actual;
      for (let i = 0; i < 10 && cambios[destino]; i++) destino = cambios[destino];
      aliases[viejo] = destino;
    }
    return aliases;
  } catch {
    // Sin publicación anterior no hay slugs que redirigir.
    return {};
  }
}

export interface PublishResult {
  year: number;
  version: number;
  publishedAt: string;
  jsonPath: string;
  /** Ruta del `cofradias.ts` regenerado, si se ha podido escribir. */
  dataPath: string | null;
  /** `true` si la app pública ya sirve esta versión sin reconstruir. */
  live: boolean;
  /** Versión de la que se ha restaurado, si aplica. */
  restoredFrom?: number;
}

/**
 * Publica la temporada:
 *  1. Guarda una versión inmutable en `<CARRERA_DATA_DIR>/vN.json`.
 *  2. Actualiza `latest.json` de forma atómica.
 *  3. En desarrollo, reescribe `src/lib/data/cofradias.ts` para que el dataset
 *     compilado también quede al día. En producción no hace falta: la app lee
 *     `latest.json` en cada petición (con caché de 5 s) y sirve los cambios sin
 *     reconstruir ni desplegar.
 *
 * La base de datos sigue siendo la fuente de verdad; el JSON es el contrato de
 * publicación y el TS es solo la semilla para nuevos entornos.
 */
export async function publicarTemporada(
  actor: string,
  nota?: string,
): Promise<PublishResult> {
  // `listCofradias` siembra la base desde el dataset generado la primera vez,
  // de modo que un cron puede publicar aunque nadie haya abierto el panel.
  const cofradiasData = await listCofradias();
  if (cofradiasData.length === 0) throw new Error("No hay cofradías para publicar");
  return crearVersion({ cofradiasData, actor, nota });
}

/**
 * Restaura una versión anterior como una publicación **nueva**.
 *
 * No se reescribe el historial: la versión antigua se copia a la cabeza con un
 * número nuevo, de modo que siempre queda rastro de lo que pasó y se puede
 * volver atrás otra vez. La app pública la sirve igual que cualquier otra y el
 * borrador del panel se alinea con ella.
 */
export async function restaurarTemporada(
  version: number,
  actor: string,
  nota?: string,
): Promise<PublishResult> {
  if (!Number.isInteger(version) || version < 1) {
    throw new Error("La versión que se quiere restaurar no es válida");
  }

  const db = await getDb();
  const ultima = await db
    .select({ version: publicaciones.version })
    .from(publicaciones)
    .orderBy(desc(publicaciones.version))
    .limit(1);
  if (ultima[0]?.version === version) {
    throw new Error("Esa versión ya es la actual");
  }

  const origen = await obtenerPublicacion(version);
  if (!origen) throw new Error(`No existe la versión v${version}`);
  if (!Array.isArray(origen.payload) || origen.payload.length === 0) {
    throw new Error(`La versión v${version} no contiene cofradías`);
  }

  const detalle = nota?.trim();

  // Alinea el borrador del panel con lo que se va a publicar: si no, la
  // siguiente edición y publicación resucitaría los cambios descartados.
  const payloadNormalizado = origen.payload.map((cofradia) => ({
    ...cofradia,
    horario: normalizarHorarioLegado(cofradia.horario) as Cofradia["horario"],
    controles: normalizarControlesLegado(cofradia.controles) as Cofradia["controles"],
  }));
  await reemplazarCofradias(payloadNormalizado, actor);

  return crearVersion({
    cofradiasData: payloadNormalizado,
    actor,
    nota: `Restauración de v${version}${detalle ? ` · ${detalle}` : ""}`,
    restoredFrom: version,
  });
}

interface NuevaVersion {
  cofradiasData: Cofradia[];
  actor: string;
  nota?: string;
  restoredFrom?: number;
}

async function crearVersion({
  cofradiasData,
  actor,
  nota,
  restoredFrom,
}: NuevaVersion): Promise<PublishResult> {
  const db = await getDb();
  const publishedAt = new Date().toISOString();
  // Las versiones históricas pueden traer `encierro`: se publican ya con el
  // vocabulario actual para no reintroducir el campo antiguo en el dataset.
  const cofradiasNormalizadas = cofradiasData.map((cofradia) => ({
    ...cofradia,
    horario: normalizarHorarioLegado(cofradia.horario) as Cofradia["horario"],
    controles: normalizarControlesLegado(cofradia.controles) as Cofradia["controles"],
  }));

  // Reserva la fila en la base antes de tocar el disco. El índice único
  // `(year, version)` evita que dos publicaciones simultáneas repitan número;
  // si el INSERT choca, `onConflictDoNothing` no devuelve fila y se recalcula
  // max+1. Publicación y auditoría van en la misma transacción para que no
  // quede una versión publicada sin rastro.
  let version: number | null = null;
  for (let intento = 0; intento < MAX_INTENTOS_VERSION && version === null; intento++) {
    version = await db.transaction(async (tx) => {
      const ultima = await tx
        .select({ version: publicaciones.version })
        .from(publicaciones)
        .orderBy(desc(publicaciones.version))
        .limit(1);
      const candidata = (ultima[0]?.version ?? 0) + 1;

      const insertadas = await tx
        .insert(publicaciones)
        .values({
          id: crypto.randomUUID(),
          year: YEAR,
          version: candidata,
          createdBy: actor,
          nota: nota ?? null,
          payload: cofradiasNormalizadas,
        })
        .onConflictDoNothing()
        .returning({ version: publicaciones.version });

      const fila = insertadas[0];
      if (!fila) return null; // otra publicación ganó esa versión: reintentar

      await tx.insert(auditoria).values({
        id: crypto.randomUUID(),
        actor,
        accion: restoredFrom ? "restaurar" : "publicar",
        entidad: "temporada",
        entidadId: String(YEAR),
        antes: restoredFrom ? { version: restoredFrom } : null,
        despues: {
          version: fila.version,
          cofradias: cofradiasNormalizadas.length,
          ...(restoredFrom ? { origen: restoredFrom } : {}),
        },
      });

      return fila.version;
    });
  }
  if (version === null) {
    throw new Error(
      "No se pudo reservar una versión de publicación; vuelve a intentarlo",
    );
  }

  const payload = {
    year: YEAR,
    version,
    publishedAt,
    generatedBy: actor,
    note: nota ?? null,
    restoredFrom: restoredFrom ?? null,
    aliases: await aliasesDePublicacionActual(cofradiasNormalizadas),
    cofradias: cofradiasNormalizadas,
  };

  // El JSON se escribe solo cuando la fila ya está confirmada: si el disco
  // falla, el historial conserva la versión y la app sigue sirviendo la
  // anterior, en lugar de publicar un fichero que la base no conoce.
  const serialized = JSON.stringify(payload, null, 2);
  const destino = dataDir();
  await fs.mkdir(/* turbopackIgnore: true */ destino, { recursive: true });
  await escribirAtomico(versionFile(version), serialized);
  await escribirAtomico(latestFile(), serialized);
  invalidarDatosRuntime();
  await podarVersionesAntiguas(version);

  // La semilla TS ya no se reescribe: todas las vistas leen el JSON publicado
  // a través de `getCofradiasRuntime`. `dataPath` se mantiene en el contrato
  // por compatibilidad con el panel, pero siempre es null.
  const dataPath: string | null = null;

  return {
    year: YEAR,
    version,
    publishedAt,
    jsonPath: latestFile(),
    dataPath,
    live: true,
    ...(restoredFrom ? { restoredFrom } : {}),
  };
}

/**
 * Borra las versiones en disco más antiguas, conservando las últimas
 * `RETENCION_VERSIONES`. No toca `latest.json` ni el historial de PGlite.
 */
async function podarVersionesAntiguas(versionActual: number): Promise<void> {
  try {
    const nombres = await fs.readdir(/* turbopackIgnore: true */ dataDir());
    const versiones = nombres
      .map((nombre) => {
        const coincidencia = /^v(\d+)\.json$/.exec(nombre);
        return coincidencia ? Number(coincidencia[1]) : null;
      })
      .filter((numero): numero is number => numero !== null)
      .sort((a, b) => b - a);

    const conservar = new Set(versiones.slice(0, RETENCION_VERSIONES));
    conservar.add(versionActual);
    await Promise.all(
      versiones
        .filter((numero) => !conservar.has(numero))
        .map((numero) => fs.rm(versionFile(numero), { force: true })),
    );
  } catch {
    // La poda es mantenimiento: si falla, la publicación ya está hecha.
  }
}

/** Escribe primero a un temporal y renombra, para no servir JSON a medias. */
async function escribirAtomico(file: string, contenido: string): Promise<void> {
  // `randomUUID` evita colisiones entre peticiones concurrentes; el PID solo
  // distingue procesos y dos publicaciones simultáneas lo compartirían.
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(temp, contenido, "utf8");
  try {
    await fs.rename(temp, file);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => {});
    throw error;
  }
}

