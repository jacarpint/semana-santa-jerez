import type {
  Cofradia,
  CofradiaEnVivo,
  EstadoCofradia,
  LatLng,
} from "./types";
import { getVentana, duracionCortejoMin } from "./horario";
import { interpolate, bearing } from "./geo";
import { minutesOfDay, timeFromMinutes, toHHMM } from "./demo-clock";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface PosicionRecorrido {
  lat: number;
  lon: number;
  segmento: number;
  /** Rumbo en grados del tramo actual (0 = norte). */
  angulo: number;
  /** Hito por el que ya ha pasado. */
  hitoActual: string | null;
  hitoSiguiente: string | null;
  /** Progreso 0..1 según el minuto de recorrido. */
  progreso: number;
}

/**
 * Posición del cortejo a los `minuto` minutos de la salida.
 * Interpola linealmente entre los hitos del recorrido.
 */
export function posicionEnMinuto(cofradia: Cofradia, minuto: number): PosicionRecorrido {
  const hitos = cofradia.recorrido.hitos;
  if (hitos.length === 0) {
    throw new Error(`La cofradía ${cofradia.id} no tiene recorrido`);
  }
  const duracion = Math.max(1, cofradia.recorrido.duracionTotalMin);
  const progreso = clamp(minuto / duracion, 0, 1);

  if (minuto <= hitos[0].minuto) {
    return {
      lat: hitos[0].lat,
      lon: hitos[0].lon,
      segmento: 0,
      angulo: hitos.length > 1 ? bearing(hitos[0], hitos[1]) : 0,
      hitoActual: null,
      hitoSiguiente: hitos[0]?.nombre ?? null,
      progreso,
    };
  }

  const last = hitos[hitos.length - 1];
  if (minuto >= last.minuto) {
    return {
      lat: last.lat,
      lon: last.lon,
      segmento: hitos.length - 2,
      angulo:
        hitos.length > 1
          ? bearing(hitos[hitos.length - 2], last)
          : 0,
      hitoActual: last.nombre,
      hitoSiguiente: null,
      progreso,
    };
  }

  for (let i = 0; i < hitos.length - 1; i++) {
    const a = hitos[i];
    const b = hitos[i + 1];
    if (minuto >= a.minuto && minuto <= b.minuto) {
      const span = Math.max(1e-6, b.minuto - a.minuto);
      const t = (minuto - a.minuto) / span;
      const punto = interpolate(a, b, t);
      return {
        lat: punto.lat,
        lon: punto.lon,
        segmento: i,
        angulo: bearing(a, b),
        hitoActual: a.nombre,
        hitoSiguiente: b.nombre,
        progreso,
      };
    }
  }

  const fallback = hitos[hitos.length - 1];
  return {
    lat: fallback.lat,
    lon: fallback.lon,
    segmento: hitos.length - 2,
    angulo: 0,
    hitoActual: fallback.nombre,
    hitoSiguiente: null,
    progreso,
  };
}

/** Estado del cortejo en un instante concreto. */
export function getEstadoEnVivo(cofradia: Cofradia, when: Date): CofradiaEnVivo {
  const ventana = getVentana(cofradia);
  const minuto = (when.getTime() - ventana.salida.getTime()) / 60_000;
  const duracionCortejo = duracionCortejoMin(cofradia);

  const estado: EstadoCofradia =
    minuto < 0
      ? "antes"
      : when >= ventana.encierro
        ? "recogida"
        : when >= ventana.carreraFin
          ? "volviendo"
          : when >= ventana.carreraInicio
            ? "en-carrera"
            : "en-la-calle";

  const salio = minuto >= 0 && when < ventana.encierro;
  const cabeza = salio ? posicionEnMinuto(cofradia, minuto) : null;
  // La cola del cortejo llega `duracionCortejo` minutos después de la cabeza.
  const colaPos = salio ? posicionEnMinuto(cofradia, Math.max(0, minuto - duracionCortejo)) : null;

  const hitoActual = cabeza?.hitoActual ?? null;
  const hitoSiguiente = cabeza?.hitoSiguiente ?? cofradia.recorrido.hitos[0]?.nombre ?? null;

  return {
    cofradia,
    estado,
    posicion: cabeza ? { lat: cabeza.lat, lon: cabeza.lon } : null,
    cola: colaPos ? { lat: colaPos.lat, lon: colaPos.lon } : null,
    minuto,
    progreso: cabeza?.progreso ?? 0,
    minutosParaSalida: Math.max(0, Math.ceil(-minuto)),
    minutosParaEncierro: Math.max(
      0,
      Math.ceil((ventana.encierro.getTime() - when.getTime()) / 60_000),
    ),
    hitoActual,
    hitoSiguiente,
  };
}

/** Cofradías que en este momento tienen cortejo en la calle. */
export function getCofradiasEnLaCalle(cofradias: Cofradia[], when: Date): CofradiaEnVivo[] {
  return cofradias
    .map((c) => getEstadoEnVivo(c, when))
    .filter((v) => v.estado === "en-la-calle" || v.estado === "en-carrera" || v.estado === "volviendo")
    .sort((a, b) => b.progreso - a.progreso);
}

/** Cofradías con cortejo en la carrera oficial en este momento. */
export function getCofradiasEnCarrera(cofradias: Cofradia[], when: Date): CofradiaEnVivo[] {
  return getCofradiasEnLaCalle(cofradias, when).filter((v) => v.estado === "en-carrera");
}

export type TipoHitoSemana = "salida" | "carrera-inicio" | "carrera-fin" | "encierro";

export interface ProximoHito {
  cofradia: Cofradia;
  tipo: TipoHitoSemana;
  hora: Date;
  minutos: number;
  descripcion: string;
}

/** Próximo hito (salida, carrera o encierro) de toda la semana. */
export function getProximoHito(cofradias: Cofradia[], when: Date): ProximoHito | null {
  const candidatos: ProximoHito[] = [];
  for (const cofradia of cofradias) {
    const v = getVentana(cofradia);
    const entradas: { tipo: TipoHitoSemana; hora: Date; descripcion: string }[] = [
      { tipo: "salida", hora: v.salida, descripcion: `Salida de ${cofradia.nombreCorto}` },
      {
        tipo: "carrera-inicio",
        hora: v.carreraInicio,
        descripcion: `${cofradia.nombreCorto} entra en carrera oficial`,
      },
      {
        tipo: "carrera-fin",
        hora: v.carreraFin,
        descripcion: `${cofradia.nombreCorto} sale de la Catedral`,
      },
      { tipo: "encierro", hora: v.encierro, descripcion: `Encierro de ${cofradia.nombreCorto}` },
    ];
    for (const entrada of entradas) {
      if (entrada.hora > when) {
        candidatos.push({
          cofradia,
          tipo: entrada.tipo,
          hora: entrada.hora,
          minutos: Math.round((entrada.hora.getTime() - when.getTime()) / 60_000),
          descripcion: entrada.descripcion,
        });
      }
    }
  }
  candidatos.sort((a, b) => a.hora.getTime() - b.hora.getTime());
  return candidatos[0] ?? null;
}

/** Hitos de una cofradía con su hora absoluta, para la ficha de detalle. */
export function getHitosCofradia(cofradia: Cofradia) {
  const ventana = getVentana(cofradia);
  const hitos = cofradia.recorrido.hitos.map((h) => ({
    ...h,
    hora: new Date(ventana.salida.getTime() + h.minuto * 60_000),
  }));
  const carrera = {
    inicio: ventana.carreraInicio,
    fin: ventana.carreraFin,
  };
  return { hitos, carrera, salida: ventana.salida, encierro: ventana.encierro };
}

/** Hora de paso de la cabeza del cortejo por cada hito, en formato HH:MM. */
export function getHorasDePaso(cofradia: Cofradia) {
  const { hitos } = getHitosCofradia(cofradia);
  const salida: { nombre: string; hora: string; minuto: number }[] = [];
  for (const hito of hitos) {
    // La geometría repite el nombre de la calle en cada punto: se conserva la
    // primera hora de paso de cada tramo consecutivo.
    if (salida.length > 0 && salida[salida.length - 1].nombre === hito.nombre) continue;
    salida.push({ nombre: hito.nombre, hora: toHHMM(hito.hora), minuto: hito.minuto });
  }
  return salida;
}

/**
 * Posiciones de los nazarenos del cortejo, distribuidas desde la cabeza hasta
 * la cola. `max` limita el número para no reventar el render.
 */
export function getNazarenoPositions(
  cofradia: Cofradia,
  when: Date,
  max = 240,
): { lat: number; lon: number; angulo: number; indice: number }[] {
  const { estado, minuto } = getEstadoEnVivo(cofradia, when);
  if (estado === "antes" || estado === "recogida") return [];
  const total = Math.min(max, cofradia.nazarenos);
  const duracion = duracionCortejoMin(cofradia);
  const out: { lat: number; lon: number; angulo: number; indice: number }[] = [];
  for (let i = 0; i < total; i++) {
    // i=0 es la cabeza; el último va justo en la cola.
    const offset = (i / Math.max(1, total - 1)) * duracion;
    const p = posicionEnMinuto(cofradia, Math.max(0, minuto - offset));
    out.push({ lat: p.lat, lon: p.lon, angulo: p.angulo, indice: i });
  }
  return out;
}

/** Posición de cada paso (el paso va delante de sus nazarenos). */
export function getPosicionesPasos(
  cofradia: Cofradia,
  when: Date,
): { pasoId: string; nombre: string; lat: number; lon: number; angulo: number }[] {
  const { estado, minuto } = getEstadoEnVivo(cofradia, when);
  if (estado === "antes" || estado === "recogida") return [];
  const duracion = duracionCortejoMin(cofradia);
  return cofradia.pasos.map((paso, i) => {
    // Los pasos se reparten a lo largo del cortejo.
    const offset = (i / Math.max(1, cofradia.pasos.length)) * duracion * 0.75;
    const p = posicionEnMinuto(cofradia, Math.max(0, minuto - offset));
    return {
      pasoId: paso.id,
      nombre: paso.nombre,
      lat: p.lat,
      lon: p.lon,
      angulo: p.angulo,
    };
  });
}

/** Minuto de la semana (0 = medianoche del Domingo de Ramos) para ordenar. */
export function minutoDeSemana(date: Date, start: Date): number {
  return Math.round((date.getTime() - start.getTime()) / 60_000);
}

/** "HH:MM" de un hito absoluto. */
export function horaDe(minutesFromMidnight: number): string {
  return toHHMM(new Date(2027, 2, 21, 0, minutesFromMidnight));
}

export { minutesOfDay, timeFromMinutes };
