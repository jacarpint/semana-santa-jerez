/**
 * Nowcast de lluvia y viento para la calle.
 *
 * Trabaja con los bloques de 15 minutos de Open-Meteo (`minutely_15`) y, si no
 * están, con las dos primeras horas del pronóstico horario. Es puro: la UI, el
 * banner y la campana usan el mismo cálculo.
 *
 * El viento entra en el nivel de riesgo: una lluvia débil con rachas fuertes
 * sigue siendo un problema para un paso, un palio o una candelería.
 */

import type { WeatherHour, WeatherMinuto, WeatherNow } from "./types";

export type NivelLluvia = "bajo" | "medio" | "alto" | "extremo";

const DIRECCIONES = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;

/** Dirección de donde viene el viento en texto (N, NE, SO…). */
export function direccionTexto(grados: number): string {
  const normal = ((grados % 360) + 360) % 360;
  return DIRECCIONES[Math.round(normal / 45) % 8] ?? "N";
}

export interface VentanaLluvia {
  /** Hora de pared del primer bloque con lluvia (HH:MM). */
  desde: string;
  /** Hora de pared del último bloque con lluvia (HH:MM). */
  hasta: string;
  /** Fecha y hora ISO del primer bloque. */
  inicio: string;
  /** Minutos desde ahora hasta el primer bloque con lluvia. */
  minutosHasta: number;
}

export interface RiesgoAhora {
  nivel: NivelLluvia;
  probMax: number;
  mmMax: number;
  rachasMax: number;
  viento: number;
  vientoDir: number;
  vientoDirTexto: string;
  ventana: VentanaLluvia | null;
  titulo: string;
  resumen: string;
  recomendacion: string;
  /** Bloques usados (15 min o 60 min según la fuente). */
  pasoMin: number;
  fuente: "minutos" | "horas" | "sin-datos";
}

const esLluvioso = (bloque: WeatherMinuto): boolean =>
  bloque.lluviaProb >= 40 ||
  bloque.lluviaMm >= 0.2 ||
  bloque.codigo >= 80 ||
  bloque.codigo >= 95;

function comoMinuto(hora: WeatherHour): WeatherMinuto {
  return {
    fecha: hora.fecha,
    hora: hora.hora,
    codigo: hora.codigo,
    lluviaProb: hora.lluviaProb,
    lluviaMm: hora.lluviaMm,
    viento: hora.viento,
    vientoDir: hora.vientoDir ?? 0,
    rachas: hora.rachas,
  };
}

function nivelDe(probMax: number, mmMax: number, rachasMax: number, tormenta: boolean): NivelLluvia {
  if (tormenta || probMax >= 80 || mmMax >= 3 || rachasMax >= 70) return "extremo";
  if (probMax >= 60 || mmMax >= 1 || rachasMax >= 50) return "alto";
  if (probMax >= 40 || mmMax >= 0.2) return "medio";
  return "bajo";
}

/**
 * Riesgo de lluvia en las próximas `horizonteMin` (por defecto 2 h).
 * No mezcla el reloj simulado: usa los bloques que empiezan «ahora» en los
 * datos de Open-Meteo.
 */
export function getRiesgoAhora(weather: WeatherNow, horizonteMin = 120): RiesgoAhora {
  const minutos = weather.minutos ?? [];
  const fuente: RiesgoAhora["fuente"] = minutos.length > 0 ? "minutos" : "horas";
  const pasoMin = fuente === "minutos" ? 15 : 60;
  const bloques: WeatherMinuto[] =
    fuente === "minutos"
      ? minutos.slice(0, Math.max(1, Math.ceil(horizonteMin / 15)))
      : (weather.horas ?? []).slice(0, Math.max(1, Math.ceil(horizonteMin / 60))).map(comoMinuto);

  const dirActual = weather.vientoDir ?? bloques[0]?.vientoDir ?? 0;
  const vientoActual = weather.viento ?? bloques[0]?.viento ?? 0;
  const rachasHorizonte = bloques.map((bloque) => bloque.rachas);
  const rachasMax = Math.max(weather.rachas ?? 0, ...rachasHorizonte, 0);
  const dirTexto = direccionTexto(dirActual);

  if (bloques.length === 0) {
    return {
      nivel: "bajo",
      probMax: 0,
      mmMax: 0,
      rachasMax,
      viento: vientoActual,
      vientoDir: dirActual,
      vientoDirTexto: dirTexto,
      ventana: null,
      titulo: "Sin datos de lluvia",
      resumen: "No hay previsión disponible en este momento.",
      recomendacion: "Consulta los avisos oficiales antes de salir.",
      pasoMin,
      fuente: "sin-datos",
    };
  }

  const indicesLluvia = bloques
    .map((bloque, indice) => (esLluvioso(bloque) ? indice : -1))
    .filter((indice) => indice >= 0);

  const probMax = Math.max(...bloques.map((bloque) => bloque.lluviaProb));
  const mmMax = Math.max(...bloques.map((bloque) => bloque.lluviaMm));
  const tormenta = bloques.some((bloque) => bloque.codigo >= 95);

  if (indicesLluvia.length === 0) {
    const nivel = rachasMax >= 50 ? "medio" : "bajo";
    return {
      nivel,
      probMax,
      mmMax,
      rachasMax,
      viento: vientoActual,
      vientoDir: dirActual,
      vientoDirTexto: dirTexto,
      ventana: null,
      titulo: "Sin lluvia prevista",
      resumen: `No se espera lluvia en las próximas ${Math.round((bloques.length * pasoMin) / 60)} horas.`,
      recomendacion:
        rachasMax >= 50
          ? `Atención al viento: rachas de ${rachasMax} km/h del ${dirTexto}. Puede complicar pasos y velas.`
          : `Viento del ${dirTexto} a ${vientoActual} km/h, rachas de ${rachasMax} km/h.`,
      pasoMin,
      fuente,
    };
  }

  const primero = bloques[indicesLluvia[0]!]!;
  const ultimo = bloques[indicesLluvia[indicesLluvia.length - 1]!]!;
  const ventana: VentanaLluvia = {
    desde: primero.hora,
    hasta: ultimo.hora,
    inicio: `${primero.fecha}T${primero.hora}:00`,
    minutosHasta: indicesLluvia[0]! * pasoMin,
  };
  const nivel = nivelDe(probMax, mmMax, rachasMax, tormenta);
  const enTexto =
    ventana.minutosHasta <= 0
      ? "ahora mismo"
      : ventana.minutosHasta < 60
        ? `en ${ventana.minutosHasta} min`
        : `en ${Math.round(ventana.minutosHasta / 60)} h`;

  const titulo =
    nivel === "extremo"
      ? "Riesgo alto de lluvia o tormenta"
      : nivel === "alto"
        ? "Lluvia probable en las próximas horas"
        : "Puede llover en las próximas horas";

  const resumen = `Lluvia posible ${enTexto}, entre las ${ventana.desde} y las ${ventana.hasta}: hasta ${probMax} % de probabilidad y ${mmMax.toFixed(1)} mm.`;

  const recomendacion =
    nivel === "alto" || nivel === "extremo"
      ? `Con rachas de ${rachasMax} km/h del ${dirTexto}, si la lluvia llega el cortejo puede retrasarse o suspenderse. Consulta los avisos oficiales.`
      : `Viento del ${dirTexto} a ${vientoActual} km/h, rachas de ${rachasMax} km/h. Lleva chubasquero y sigue los avisos oficiales.`;

  return {
    nivel,
    probMax,
    mmMax,
    rachasMax,
    viento: primero.viento,
    vientoDir: primero.vientoDir,
    vientoDirTexto: direccionTexto(primero.vientoDir),
    ventana,
    titulo,
    resumen,
    recomendacion,
    pasoMin,
    fuente,
  };
}

export const NIVEL_LLUVIA_INFO: Record<
  NivelLluvia,
  { label: string; tone: "green" | "gold" | "wine"; color: string }
> = {
  bajo: { label: "Sin lluvia", tone: "green", color: "text-emerald-200" },
  medio: { label: "Posible", tone: "gold", color: "text-gold-200" },
  alto: { label: "Probable", tone: "wine", color: "text-orange-200" },
  extremo: { label: "Riesgo alto", tone: "wine", color: "text-red-200" },
};
