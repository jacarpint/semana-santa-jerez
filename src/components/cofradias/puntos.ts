import type { Cofradia, PuntoRecomendado } from "@/lib/types";
import {
  getPuntoRecomendado,
  getRecomendadosDeCofradia,
} from "@/lib/data/places";

/**
 * Puntos recomendados de una cofradía.
 *
 * Combina las dos fuentes de verdad del modelo: los ids declarados en la propia
 * cofradía (`puntosRecomendados`) y la relación inversa de
 * `PUNTO_RECOMENDADO.cofradias`. Así la ficha sigue mostrando sitios aunque en
 * los datos de demostración una de las dos direcciones esté incompleta.
 */
export function recomendadosDeCofradia(cofradia: Cofradia): PuntoRecomendado[] {
  const ids = new Set<string>([
    ...cofradia.puntosRecomendados,
    ...getRecomendadosDeCofradia(cofradia.id).map((recomendado) => recomendado.id),
  ]);

  const resultado: PuntoRecomendado[] = [];
  for (const id of ids) {
    try {
      resultado.push(getPuntoRecomendado(id));
    } catch {
      // Id sin punto asociado en la demo: se ignora en lugar de romper la ficha.
    }
  }
  return resultado;
}

/** Cofradías que pasan por un punto recomendado (relación en ambos sentidos). */
export function cofradiasDePunto(
  recomendado: PuntoRecomendado,
  cofradias: Cofradia[],
): Cofradia[] {
  return cofradias.filter(
    (cofradia) =>
      recomendado.cofradias.includes(cofradia.id) ||
      cofradia.puntosRecomendados.includes(recomendado.id),
  );
}
