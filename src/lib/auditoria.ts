/**
 * Helpers de presentación del registro de auditoría.
 *
 * La tabla `auditoria` guarda JSON arbitrario (`antes`/`despues`). Estas
 * funciones lo convierten en etiquetas legibles y resúmenes cortos, y se
 * mantienen puras para poder probarlas sin base de datos.
 */

export interface EntradaResumible {
  accion: string;
  entidad: string;
  entidadId?: string | null;
  antes?: unknown;
  despues?: unknown;
}

const ACCIONES: Record<string, string> = {
  publicar: "Publicar temporada",
  restaurar: "Restaurar versión",
  "restaurar-borrador": "Restaurar borrador",
  editar: "Editar ficha",
  aprobar: "Aprobar aviso",
  rechazar: "Rechazar aviso",
  ajustes: "Cambiar ajustes",
  "crear-token": "Crear token",
  "revocar-token": "Revocar token",
};

const ENTIDADES: Record<string, string> = {
  temporada: "Temporada",
  cofradia: "Cofradía",
  ajustes: "Ajustes",
  reporte: "Aviso ciudadano",
  "api-token": "Token de API",
};

const CAMPOS: Record<string, string> = {
  horario: "horario",
  controles: "controles",
  version: "versión",
  cofradias: "nº de hermandades",
  margenCorteMin: "margen de cortes",
  origen: "origen",
  slug: "slug",
  nota: "nota",
};

export function etiquetaAccion(accion: string): string {
  return ACCIONES[accion] ?? accion;
}

export function etiquetaEntidad(entidad: string): string {
  return ENTIDADES[entidad] ?? entidad;
}

export function etiquetaCampo(campo: string): string {
  return CAMPOS[campo] ?? campo;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}

/** Serializa con claves ordenadas para comparar objetos sin falsos positivos. */
function estable(valor: unknown): string {
  if (valor === null || typeof valor !== "object") return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map(estable).join(",")}]`;
  const objeto = valor as Record<string, unknown>;
  return `{${Object.keys(objeto)
    .sort()
    .map((clave) => `${JSON.stringify(clave)}:${estable(objeto[clave])}`)
    .join(",")}}`;
}

/** Campos cuyo contenido cambia entre `antes` y `despues`. */
export function camposCambiados(antes: unknown, despues: unknown): string[] {
  if (!esObjeto(despues)) return [];
  if (!esObjeto(antes)) return Object.keys(despues).sort();
  const claves = new Set([...Object.keys(antes), ...Object.keys(despues)]);
  return [...claves]
    .filter((clave) => estable(antes[clave]) !== estable(despues[clave]))
    .sort();
}

/** Resumen de una entrada en una sola línea. */
export function resumenEntrada(entrada: EntradaResumible): string {
  const despues = esObjeto(entrada.despues) ? entrada.despues : null;

  if (entrada.accion === "publicar" || entrada.accion === "restaurar") {
    const version = typeof despues?.version === "number" ? despues.version : null;
    const total = typeof despues?.cofradias === "number" ? despues.cofradias : null;
    const origen = typeof despues?.origen === "number" ? despues.origen : null;
    const piezas: string[] = [];
    if (version !== null) piezas.push(`Nueva v${version}`);
    if (origen !== null) piezas.push(`desde v${origen}`);
    if (total !== null) piezas.push(`${total} hermandades`);
    return piezas.length > 0 ? piezas.join(" · ") : "Publicación";
  }

  if (entrada.accion === "ajustes") {
    const margen =
      typeof despues?.margenCorteMin === "number" ? despues.margenCorteMin : null;
    return margen === null ? "Cambio de ajustes" : `Margen de cortes: ${margen} min`;
  }

  const campos = camposCambiados(entrada.antes, entrada.despues);
  if (campos.length > 0) {
    return `Cambian: ${campos.map(etiquetaCampo).join(", ")}`;
  }

  if (entrada.entidadId) return `${etiquetaEntidad(entrada.entidad)} · ${entrada.entidadId}`;
  return etiquetaEntidad(entrada.entidad);
}
