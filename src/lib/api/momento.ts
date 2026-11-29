import { DEMO_DAYS, momentoDeJornadaEnZona } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIAS = new Set<string>(DEMO_DAYS.map((dia) => dia.id));

export interface MomentoBody {
  when?: unknown;
  day?: unknown;
  time?: unknown;
  mode?: unknown;
}

/**
 * Resuelve el instante de una petición:
 *
 * - en simulación, `day` + `time` se interpretan en `Europe/Madrid`, así que
 *   un cliente en otra zona horaria ve los mismos cortes y avisos;
 * - en directo (o si faltan datos), se usa el instante ISO `when`.
 *
 * Es la única puerta de entrada de las APIs que comparan con ventanas de
 * cofradías; evita que cliente y servidor interpreten "las 21:10" distinto.
 */
export function resolverMomento(body: MomentoBody | null | undefined): Date {
  if (
    body?.mode === "simulado" &&
    typeof body.day === "string" &&
    DIAS.has(body.day) &&
    typeof body.time === "string" &&
    HORA.test(body.time)
  ) {
    return momentoDeJornadaEnZona(body.day as DayId, body.time);
  }

  if (typeof body?.when === "string") {
    const fecha = new Date(body.when);
    if (!Number.isNaN(fecha.getTime())) return fecha;
  }

  return new Date();
}
