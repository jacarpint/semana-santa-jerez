/**
 * Colores del hábito de los nazarenos documentados desde fuentes públicas de
 * Jerez, con su procedencia. Alimentan el dataset generado y la capa 3D.
 *
 * Dos hermandades no tienen fuente fiable (`sinFuente`): conservan el color
 * aproximado del dataset y se marcan explícitamente como pendientes.
 */

import crudos from "./colores-reales.json";

export interface ColorReal {
  tunica: string;
  capirote: string;
  acento: string;
  descripcion: string;
  fuente: string;
  confianza: "alta" | "media" | "baja";
  sinFuente?: false;
}

export interface ColorSinFuente {
  sinFuente: true;
  nota: string;
}

export type EntradaColor = ColorReal | ColorSinFuente;

export const COLORES_REALES = crudos as Record<string, EntradaColor>;

export function esColorDocumentado(entrada: EntradaColor | undefined): entrada is ColorReal {
  return Boolean(entrada && !entrada.sinFuente);
}

/** Colores documentados, para el generador y los tests. */
export function coloresDocumentados(): Record<string, ColorReal> {
  const resultado: Record<string, ColorReal> = {};
  for (const [slug, entrada] of Object.entries(COLORES_REALES)) {
    if (esColorDocumentado(entrada)) resultado[slug] = entrada;
  }
  return resultado;
}
