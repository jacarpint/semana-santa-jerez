import type {
  Cofradia,
  CofradiaEnVivo,
  EstadoCofradia,
  LatLng,
} from "./types";
import { getVentana, duracionCortejoMin } from "./horario";
import { offsetsNazarenos, offsetsPasos } from "./cortejo";
import { interpolate, bearing } from "./geo";
import { minutesOfDay, timeFromMinutes } from "./demo-clock";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Campos mínimos para calcular el estado sin geometría. */
type CofradiaBase = Pick<Cofradia, "dia" | "horario"> & {
  controles: { nombre: string; minutoCabeza: number }[];
  /** Los resúmenes no traen hitos, pero sí la duración del itinerario. */
  duracionRecorridoMin?: number;
  /** La cofradía completa sí trae el recorrido. */
  recorrido?: { duracionTotalMin: number };
};

/**
 * Duración del itinerario: el único denominador para el progreso y para la
 * interpolación. Antes la tarjeta podía usar `duracionRecorridoMin` y el
 * marcador `recorrido.duracionTotalMin`, con porcentajes distintos.
 */
export function duracionItinerarioMin(cofradia: CofradiaBase): number {
  return (
    cofradia.duracionRecorridoMin ??
    cofradia.recorrido?.duracionTotalMin ??
    getVentana(cofradia).duracionTotalMin
  );
}

/** El recorrido debe existir, tener al menos dos hitos y ser no decreciente. */
export function recorridoValido(cofradia: Pick<Cofradia, "recorrido">): boolean {
  const hitos = cofradia.recorrido?.hitos;
  if (!hitos || hitos.length < 2) return false;
  for (let i = 1; i < hitos.length; i++) {
    if (hitos[i].minuto < hitos[i - 1].minuto) return false;
  }
  return true;
}

/** Además del estado, el próximo hito necesita el nombre para el texto. */
type CofradiaConNombre = CofradiaBase & Pick<Cofradia, "nombreCorto">;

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
export function posicionEnMinuto(
  cofradia: Cofradia,
  minuto: number,
  duracion = cofradia.recorrido.duracionTotalMin,
): PosicionRecorrido {
  const hitos = cofradia.recorrido.hitos;
  if (hitos.length === 0) {
    throw new Error(`La cofradía ${cofradia.id} no tiene recorrido`);
  }
  const total = Math.max(1, duracion);
  const progreso = clamp(minuto / total, 0, 1);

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

export interface EstadoResumenCofradia {
  estado: EstadoCofradia;
  /** Minutos desde la salida (negativo si aún no ha salido). */
  minuto: number;
  /** Progreso 0..1 del cortejo por su recorrido. */
  progreso: number;
  minutosParaSalida: number;
  minutosParaRecogida: number;
  hitoActual: string | null;
  hitoSiguiente: string | null;
}

/**
 * Estado del cortejo sin calcular posiciones: no necesita la geometría del
 * recorrido. Es lo que usan las tarjetas, el plan y la portada.
 */
export function getEstadoResumen(
  cofradia: CofradiaBase,
  when: Date,
  /** Minutos que tarda el cortejo completo en pasar; alarga la carrera. */
  duracionCortejo?: number,
): EstadoResumenCofradia {
  const ventana = getVentana(cofradia);
  const minuto = (when.getTime() - ventana.salida.getTime()) / 60_000;
  // `carreraFin` es cuando sale la cruz de guía. El cortejo sigue dentro de la
  // carrera oficial hasta que pasa el último paso, `duracionCortejo` después.
  const finCarrera =
    duracionCortejo === undefined
      ? ventana.carreraFin
      : new Date(
          Math.min(
            ventana.carreraFin.getTime() + duracionCortejo * 60_000,
            ventana.recogida.getTime(),
          ),
        );

  const estado: EstadoCofradia =
    minuto < 0
      ? "antes"
      : when >= ventana.recogida
        ? "recogida"
        : when >= finCarrera
          ? "volviendo"
          : when >= ventana.carreraInicio
            ? "en-carrera"
            : "en-la-calle";

  const salio = minuto >= 0 && when < ventana.recogida;
  // Un único denominador: el del itinerario que usa `posicionEnMinuto`. Si se
  // editan horario y hitos por separado en el panel, ficha y mapa siguen
  // coincidiendo. Para datos antiguos sin esa duración se usa la del horario.
  const duracionItinerario = duracionItinerarioMin(cofradia);
  // No se condiciona a `salio`: al recoger el cortejo ha recorrido el 100 %,
  // no el 0 %. Antes la barra caía a cero justo al entrar en el templo.
  const progreso =
    minuto < 0 ? 0 : clamp(minuto / Math.max(1, duracionItinerario), 0, 1);

  // Los hitos visibles son los controles oficiales, no cada punto del trazado:
  // así el mapa no anuncia "Catedral" cuando el cortejo aún está en su barrio.
  const salidaMin = minutesOfDay(cofradia.horario.salida);
  const controles = cofradia.controles
    .map((control) => ({ ...control, relativo: control.minutoCabeza - salidaMin }))
    .sort((a, b) => a.relativo - b.relativo);
  const hitoActual =
    [...controles].reverse().find((control) => control.relativo <= minuto)?.nombre ?? null;
  const hitoSiguiente = controles.find((control) => control.relativo > minuto)?.nombre ?? null;

  return {
    estado,
    minuto,
    progreso,
    minutosParaSalida: Math.max(0, Math.ceil(-minuto)),
    minutosParaRecogida: Math.max(
      0,
      Math.ceil((ventana.recogida.getTime() - when.getTime()) / 60_000),
    ),
    hitoActual,
    hitoSiguiente,
  };
}

/** Estado del cortejo en un instante concreto. */
export function getEstadoEnVivo(cofradia: Cofradia, when: Date): CofradiaEnVivo {
  const ventana = getVentana(cofradia);
  const resumen = getEstadoResumen(cofradia, when, duracionCortejoMin(cofradia));
  const salio = resumen.minuto >= 0 && when < ventana.recogida;
  // Un recorrido vacío o desordenado no debe tumbar todo el mapa: se devuelve
  // el estado sin posición y el snapshot filtra esa cofradía.
  const puedePosicionar = salio && recorridoValido(cofradia);
  const duracionItinerario = duracionItinerarioMin(cofradia);
  const cabeza = puedePosicionar
    ? posicionEnMinuto(cofradia, resumen.minuto, duracionItinerario)
    : null;
  // La cola del cortejo llega `duracionCortejo` minutos después de la cabeza.
  const colaPos = puedePosicionar
    ? posicionEnMinuto(
        cofradia,
        Math.max(0, resumen.minuto - duracionCortejoMin(cofradia)),
        duracionItinerario,
      )
    : null;

  return {
    cofradia,
    ...resumen,
    posicion: cabeza ? { lat: cabeza.lat, lon: cabeza.lon } : null,
    cola: colaPos ? { lat: colaPos.lat, lon: colaPos.lon } : null,
  };
}

/** Estados que significan "el cortejo está en la calle". Única fuente de verdad. */
export function estaEnLaCalle(estado: EstadoCofradia): boolean {
  return estado === "en-la-calle" || estado === "en-carrera" || estado === "volviendo";
}

/** Cofradías que en este momento tienen cortejo en la calle. */
export function getCofradiasEnLaCalle(cofradias: Cofradia[], when: Date): CofradiaEnVivo[] {
  return cofradias
    .filter(recorridoValido)
    .map((c) => getEstadoEnVivo(c, when))
    .filter((v) => estaEnLaCalle(v.estado))
    .sort((a, b) => b.progreso - a.progreso);
}

export type TipoHitoSemana = "salida" | "carrera-inicio" | "carrera-fin" | "recogida";

export interface ProximoHito {
  cofradia: CofradiaConNombre;
  tipo: TipoHitoSemana;
  hora: Date;
  minutos: number;
  descripcion: string;
}

/** Próximo hito (salida, carrera o recogida) de toda la semana. */
export function getProximoHito(
  cofradias: readonly CofradiaConNombre[],
  when: Date,
): ProximoHito | null {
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
      { tipo: "recogida", hora: v.recogida, descripcion: `Recogida de ${cofradia.nombreCorto}` },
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
    estacion: ventana.estacion,
    fin: ventana.carreraFin,
  };
  return {
    hitos,
    carrera,
    salida: ventana.salida,
    salidaUltimoPaso: ventana.salidaUltimoPaso,
    recogidaCruz: ventana.recogidaCruz,
    recogida: ventana.recogida,
    controles: cofradia.controles,
  };
}

/** Hora de paso de la cabeza del cortejo por los controles oficiales. */
export function getHorasDePaso(cofradia: Cofradia) {
  const salidaMin = minutesOfDay(cofradia.horario.salida);
  return cofradia.controles.map((control) => ({
    nombre: control.nombre,
    hora: control.horaCabeza,
    minuto: control.minutoCabeza - salidaMin,
  }));
}

export interface PosicionNazareno {
  lat: number;
  lon: number;
  angulo: number;
  indice: number;
  /** Minutos por detrás de la cruz de guía, útil sincronizar capas 2D y 3D. */
  offsetMin: number;
}

/**
 * Posiciones de los nazarenos del cortejo, distribuidas solo por los huecos
 * entre pasos (nunca encima del espacio reservado a un paso). `max` limita el
 * número para no reventar el render.
 */
export function getNazarenoPositions(
  cofradia: Cofradia,
  when: Date,
  max = 240,
): PosicionNazareno[] {
  if (!recorridoValido(cofradia)) return [];
  const { estado, minuto } = getEstadoEnVivo(cofradia, when);
  if (estado === "antes" || estado === "recogida") return [];
  const total = Math.min(max, cofradia.nazarenos);
  const duracion = duracionItinerarioMin(cofradia);
  const out: PosicionNazareno[] = [];
  offsetsNazarenos(cofradia, total).forEach((offset, i) => {
    const p = posicionEnMinuto(cofradia, Math.max(0, minuto - offset), duracion);
    out.push({ lat: p.lat, lon: p.lon, angulo: p.angulo, indice: i, offsetMin: offset });
  });
  return out;
}

export interface PosicionPaso {
  pasoId: string;
  nombre: string;
  lat: number;
  lon: number;
  angulo: number;
  /** Minutos por detrás de la cruz de guía. */
  offsetMin: number;
}

/** Posición de cada paso; el último cierra el cortejo. */
export function getPosicionesPasos(cofradia: Cofradia, when: Date): PosicionPaso[] {
  if (!recorridoValido(cofradia)) return [];
  const { estado, minuto } = getEstadoEnVivo(cofradia, when);
  if (estado === "antes" || estado === "recogida") return [];
  const duracion = duracionItinerarioMin(cofradia);
  return cofradia.pasos.map((paso, i) => {
    const offset = offsetsPasos(cofradia)[i];
    const p = posicionEnMinuto(cofradia, Math.max(0, minuto - offset), duracion);
    return {
      pasoId: paso.id,
      nombre: paso.nombre,
      lat: p.lat,
      lon: p.lon,
      angulo: p.angulo,
      offsetMin: offset,
    };
  });
}

export { minutesOfDay, timeFromMinutes };
