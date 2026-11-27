/**
 * Parámetros de los cortes de tráfico.
 *
 * `NEXT_PUBLIC_CORTE_MARGEN_MIN` controla cuántos minutos antes de la cabeza
 * y después de la cola se mantiene cortado el tramo que ocupa un cortejo.
 * Se lee en servidor y en cliente (mapa y planificador), así que debe llevar
 * el prefijo NEXT_PUBLIC_ y requiere reconstruir la app al cambiarlo.
 */

export const MARGEN_CORTE_DEFECTO_MIN = 10;
export const MARGEN_CORTE_MAX_MIN = 60;

/** Normaliza el valor de entorno: entero entre 0 y 60; si no es válido, 10. */
export function margenCorteDesdeEntorno(valor?: string | null): number {
  if (valor === undefined || valor === null || valor.trim() === "") {
    return MARGEN_CORTE_DEFECTO_MIN;
  }
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return MARGEN_CORTE_DEFECTO_MIN;
  return Math.min(MARGEN_CORTE_MAX_MIN, Math.max(0, Math.round(numero)));
}

/** Normaliza un valor desconocido (formulario, JSON, entorno). */
export function normalizarMargenCorte(
  valor: unknown,
  porDefecto = MARGEN_CORTE_DEFECTO_MIN,
): number {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    return Math.min(MARGEN_CORTE_MAX_MIN, Math.max(0, Math.round(valor)));
  }
  if (typeof valor === "string") return margenCorteDesdeEntorno(valor);
  return porDefecto;
}

/**
 * Minutos de margen antes y después del paso del cortejo.
 * Por defecto 10; configura `NEXT_PUBLIC_CORTE_MARGEN_MIN=0` para ajustarlo
 * al paso exacto, o hasta 60 si se quiere ser más conservador.
 */
export const MARGEN_CORTE_MIN = margenCorteDesdeEntorno(
  process.env.NEXT_PUBLIC_CORTE_MARGEN_MIN,
);
