/**
 * Reglas del arrastre de la hoja inferior del mapa.
 *
 * Vive fuera del componente para poder probar los umbrales y la inercia sin
 * navegador. La hoja no guarda píxeles en el estado de React: el gesto aplica
 * la altura directamente al nodo y aquí solo se decide a qué altura encaja.
 */

import type { HojaSnap } from "./store";

/** De menor a mayor altura. El orden también es el orden del gesto. */
export const SNAPS_HOJA: readonly HojaSnap[] = ["peek", "media", "completa"] as const;

export type AlturasHoja = Record<HojaSnap, number>;

/** Proyección de la inercia: cuánto peso tiene la velocidad del último tramo. */
const PROYECCION_MS = 180;

/**
 * Fracción del salto al siguiente nivel que hay que recorrer para cambiar.
 * Así un gesto lento pero decidido abre la hoja sin necesidad de un tirón.
 */
const UMBRAL_SALTO = 0.28;

/**
 * Resistencia elástica en los extremos. Dentro del rango devuelve el valor
 * intacto; fuera se acerca al límite con un factor reducido.
 */
export function conResistencia(
  valor: number,
  minimo: number,
  maximo: number,
  factor = 0.22,
): number {
  if (valor < minimo) return minimo - (minimo - valor) * factor;
  if (valor > maximo) return maximo + (valor - maximo) * factor;
  return valor;
}

/**
 * Decide el snap al soltar.
 *
 * - La posición proyectada con la velocidad manda: un tirón corto y rápido
 *   puede saltar un nivel, o dos si el gesto fue largo.
 * - Además, si se ha recorrido al menos el 28 % del salto hacia el vecino, se
 *   garantiza ese paso aunque la velocidad final sea cero.
 * - Un toque sin recorrido conserva el snap actual.
 */
export function resolverSnap({
  actual,
  altura,
  velocidad = 0,
  alturas,
}: {
  actual: HojaSnap;
  /** Altura en píxeles en el momento de soltar. */
  altura: number;
  /** Velocidad vertical en px/ms; positiva al arrastrar hacia abajo. */
  velocidad?: number;
  alturas: AlturasHoja;
}): HojaSnap {
  const indiceActual = Math.max(0, SNAPS_HOJA.indexOf(actual));
  const valores = SNAPS_HOJA.map((snap) => alturas[snap]);
  const proyectada = altura - velocidad * PROYECCION_MS;

  let objetivo = indiceActual;
  let mejorDistancia = Number.POSITIVE_INFINITY;
  valores.forEach((valor, indice) => {
    const distancia = Math.abs(valor - proyectada);
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia;
      objetivo = indice;
    }
  });

  const recorrido = altura - valores[indiceActual];
  const siguiente = valores[indiceActual + 1];
  const anterior = valores[indiceActual - 1];

  if (siguiente !== undefined) {
    const umbral = (siguiente - valores[indiceActual]) * UMBRAL_SALTO;
    if (recorrido > umbral) objetivo = Math.max(objetivo, indiceActual + 1);
  }

  if (anterior !== undefined) {
    const umbral = (valores[indiceActual] - anterior) * UMBRAL_SALTO;
    if (-recorrido > umbral) objetivo = Math.min(objetivo, indiceActual - 1);
  }

  return SNAPS_HOJA[Math.min(SNAPS_HOJA.length - 1, Math.max(0, objetivo))];
}

/** Siguiente nivel en la dirección indicada, sin salirse de los extremos. */
export function siguienteSnap(actual: HojaSnap, direccion: 1 | -1): HojaSnap {
  const indice = SNAPS_HOJA.indexOf(actual);
  const destino = Math.min(SNAPS_HOJA.length - 1, Math.max(0, indice + direccion));
  return SNAPS_HOJA[destino];
}
