import type { Cofradia, DayId } from "../types";
import { COFRADIAS, getCofradiasByDay } from "./cofradias";
import { getEstadoEnVivo, getProximoHito, type ProximoHito } from "../simulator";
import { getVentana } from "../horario";
import { toHHMM } from "../demo-clock";

export interface HitoTimeline {
  id: string;
  hora: string;
  fecha: Date;
  cofradia: Cofradia;
  tipo: "salida" | "carrera-inicio" | "estacion" | "carrera-fin" | "recogida-cruz" | "recogida";
  titulo: string;
  descripcion: string;
  /** Minutos desde `when` (negativo si ya pasó). */
  minutos: number;
  pasado: boolean;
}

export interface TimelineDia {
  day: DayId;
  hitos: HitoTimeline[];
  enLaCalle: Cofradia[];
  siguiente: HitoTimeline | null;
}

/** Línea temporal del día: salidas, carrera oficial y recogidas ordenadas. */
export function getTimelineDelDia(day: DayId, when: Date): TimelineDia {
  const cofradias = getCofradiasByDay(day);
  const hitos: HitoTimeline[] = [];

  const push = (
    cofradia: Cofradia,
    tipo: HitoTimeline["tipo"],
    fecha: Date,
    titulo: string,
    descripcion: string,
  ) => {
    hitos.push({
      id: `${cofradia.id}-${tipo}`,
      hora: toHHMM(fecha),
      fecha,
      cofradia,
      tipo,
      titulo,
      descripcion,
      minutos: Math.round((fecha.getTime() - when.getTime()) / 60_000),
      pasado: fecha.getTime() < when.getTime(),
    });
  };

  for (const cofradia of cofradias) {
    const v = getVentana(cofradia);
    push(
      cofradia,
      "salida",
      v.salida,
      `Sale la cruz de guía de ${cofradia.nombreCorto}`,
      `Desde ${cofradia.templo}. El último paso sale a las ${cofradia.horario.salidaUltimoPaso}.`,
    );
    push(
      cofradia,
      "carrera-inicio",
      v.carreraInicio,
      `${cofradia.nombreCorto} entra en carrera oficial`,
      "Plaza Aladro",
    );
    push(
      cofradia,
      "estacion",
      v.estacion,
      `${cofradia.nombreCorto} en estación de penitencia`,
      "La cruz llega al templo de la carrera oficial",
    );
    push(
      cofradia,
      "carrera-fin",
      v.carreraFin,
      `${cofradia.nombreCorto} sale de la carrera oficial`,
      "La cabeza deja la Catedral; el último paso lo hará más tarde",
    );
    push(
      cofradia,
      "recogida-cruz",
      v.recogidaCruz,
      `Recogida de la cruz de ${cofradia.nombreCorto}`,
      `La cruz entra en ${cofradia.templo}`,
    );
    push(
      cofradia,
      "recogida",
      v.recogida,
      `Recogida del último paso de ${cofradia.nombreCorto}`,
      `El cortejo completo termina en ${cofradia.templo}`,
    );
  }

  hitos.sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

  const enLaCalle = cofradias.filter((c) => {
    const estado = getEstadoEnVivo(c, when).estado;
    return estado === "en-la-calle" || estado === "en-carrera" || estado === "volviendo";
  });

  return {
    day,
    hitos,
    enLaCalle,
    siguiente: hitos.find((h) => !h.pasado && h.minutos > 0) ?? null,
  };
}

/** Próximo hito de toda la semana (para la portada). */
export function getSiguienteHitoGlobal(when: Date): ProximoHito | null {
  return getProximoHito(COFRADIAS, when);
}

export interface ResumenMomentaneo {
  enLaCalle: number;
  enCarrera: number;
  proximo: ProximoHito | null;
  cofradias: Cofradia[];
}

/** Cuántas cofradías hay ahora mismo en la calle y cuál es el próximo hito. */
export function getResumenMomentaneo(when: Date): ResumenMomentaneo {
  const vivas = COFRADIAS.map((c) => getEstadoEnVivo(c, when)).filter(
    (v) => v.estado === "en-la-calle" || v.estado === "en-carrera" || v.estado === "volviendo",
  );
  return {
    enLaCalle: vivas.length,
    enCarrera: vivas.filter((v) => v.estado === "en-carrera").length,
    proximo: getProximoHito(COFRADIAS, when),
    cofradias: vivas.map((v) => v.cofradia),
  };
}
