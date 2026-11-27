import type { Cofradia } from "./types";

/**
 * Comparación entre dos versiones publicadas de la temporada.
 *
 * El panel guarda cada publicación completa e inmutable. Esta utilidad resume
 * qué hermandades se han añadido, eliminado o modificado entre dos versiones,
 * para que el Consejo pueda revisar un cambio antes de restaurar una versión
 * anterior. No toca la base de datos: es una función pura y testeable.
 */

export type CampoCambiado = keyof Cofradia;

export interface CofradiaCambiada {
  slug: string;
  nombre: string;
  tipo: "modificada";
  campos: CampoCambiado[];
}

export interface DiffTemporada {
  /** Número de cofradías en la versión anterior. */
  anteriores: number;
  /** Número de cofradías en la versión nueva. */
  nuevas: number;
  /** Cofradías que aparecen por primera vez. */
  anadidas: CofradiaCambiada[];
  /** Cofradías que desaparecen. */
  eliminadas: CofradiaCambiada[];
  /** Cofradías presentes en ambas versiones con algún campo distinto. */
  modificadas: CofradiaCambiada[];
  /** Total de hermandades afectadas (sin contar campos). */
  total: number;
}

const ETIQUETAS: Record<CampoCambiado, string> = {
  id: "Identificador",
  slug: "Slug",
  nombre: "Nombre",
  nombreCorto: "Nombre corto",
  dia: "Día",
  templo: "Templo",
  temploId: "Punto del templo",
  colores: "Colores",
  hermanos: "Hermanos",
  nazarenos: "Nazarenos",
  tiempoPasoMin: "Tiempo de paso",
  pasos: "Pasos",
  horario: "Horario",
  recorrido: "Recorrido",
  controles: "Controles horarios",
  historia: "Historia",
  curiosidades: "Curiosidades",
  puntosRecomendados: "Puntos recomendados",
  emblema: "Emblema",
};

/** Nombre legible de un campo de la ficha. */
export function etiquetaCampo(campo: CampoCambiado): string {
  return ETIQUETAS[campo] ?? campo;
}

/** Serializa con las claves ordenadas para comparar objetos sin falsos positivos. */
function estable(valor: unknown): string {
  if (valor === null || typeof valor !== "object") return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map(estable).join(",")}]`;
  const objeto = valor as Record<string, unknown>;
  const claves = Object.keys(objeto).sort();
  return `{${claves.map((clave) => `${JSON.stringify(clave)}:${estable(objeto[clave])}`).join(",")}}`;
}

function camposDistintos(antes: Cofradia, despues: Cofradia): CampoCambiado[] {
  const claves = new Set<CampoCambiado>([
    ...(Object.keys(antes) as CampoCambiado[]),
    ...(Object.keys(despues) as CampoCambiado[]),
  ]);
  return [...claves]
    .filter((campo) => estable(antes[campo]) !== estable(despues[campo]))
    .sort((a, b) => etiquetaCampo(a).localeCompare(etiquetaCampo(b), "es"));
}

export function compararTemporadas(
  anteriores: readonly Cofradia[],
  nuevas: readonly Cofradia[],
): DiffTemporada {
  const antesPorSlug = new Map(anteriores.map((cofradia) => [cofradia.slug, cofradia]));
  const despuesPorSlug = new Map(nuevas.map((cofradia) => [cofradia.slug, cofradia]));

  const anadidas: CofradiaCambiada[] = [];
  const eliminadas: CofradiaCambiada[] = [];
  const modificadas: CofradiaCambiada[] = [];

  for (const [slug, cofradia] of despuesPorSlug) {
    const antes = antesPorSlug.get(slug);
    if (!antes) {
      anadidas.push({
        slug,
        nombre: cofradia.nombreCorto || cofradia.nombre,
        tipo: "modificada",
        campos: [],
      });
      continue;
    }
    const campos = camposDistintos(antes, cofradia);
    if (campos.length > 0) {
      modificadas.push({
        slug,
        nombre: cofradia.nombreCorto || cofradia.nombre,
        tipo: "modificada",
        campos,
      });
    }
  }

  for (const [slug, cofradia] of antesPorSlug) {
    if (!despuesPorSlug.has(slug)) {
      eliminadas.push({
        slug,
        nombre: cofradia.nombreCorto || cofradia.nombre,
        tipo: "modificada",
        campos: [],
      });
    }
  }

  const porNombre = (a: CofradiaCambiada, b: CofradiaCambiada) =>
    a.nombre.localeCompare(b.nombre, "es");

  return {
    anteriores: anteriores.length,
    nuevas: nuevas.length,
    anadidas: anadidas.sort(porNombre),
    eliminadas: eliminadas.sort(porNombre),
    modificadas: modificadas.sort(porNombre),
    total: anadidas.length + eliminadas.length + modificadas.length,
  };
}

/** Texto corto para resumir un diff en una sola línea. */
export function resumirDiff(diff: DiffTemporada): string {
  if (diff.total === 0) return "Sin cambios en las hermandades";
  const partes: string[] = [];
  if (diff.anadidas.length > 0) partes.push(`${diff.anadidas.length} nueva${diff.anadidas.length === 1 ? "" : "s"}`);
  if (diff.eliminadas.length > 0) {
    partes.push(`${diff.eliminadas.length} eliminada${diff.eliminadas.length === 1 ? "" : "s"}`);
  }
  if (diff.modificadas.length > 0) {
    partes.push(`${diff.modificadas.length} modificada${diff.modificadas.length === 1 ? "" : "s"}`);
  }
  return partes.join(" · ");
}
