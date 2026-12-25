/**
 * Lectura y escritura de la selección de Horarios en la URL. Se aísla del
 * componente para poder probar enlaces profundos sin montar la página.
 */
import { DEMO_DAYS } from "./demo-clock";
import { PUNTOS_CONTROL } from "./live/horarios-punto";

export type VistaHorarios = "punto" | "tablon" | "dia";

export interface EstadoHorariosUrl {
  vista?: VistaHorarios;
  puntoId?: string;
  dia?: string;
  hora?: string;
}

export const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function leerEstadoHorarios(search: string): EstadoHorariosUrl {
  const params = new URLSearchParams(search);
  const dia = params.get("dia") ?? undefined;
  const hora = params.get("hora") ?? undefined;
  const punto = params.get("punto") ?? undefined;
  const vista = params.get("vista") ?? undefined;
  return {
    vista: vista === "punto" || vista === "tablon" || vista === "dia" ? vista : undefined,
    puntoId: punto && PUNTOS_CONTROL.some((entrada) => entrada.id === punto) ? punto : undefined,
    dia: dia && DEMO_DAYS.some((entrada) => entrada.id === dia) ? dia : undefined,
    hora: hora && HORA_VALIDA.test(hora) ? hora : undefined,
  };
}

export function construirBusquedaHorarios({
  vista,
  puntoId,
  dia,
  hora,
}: {
  vista: VistaHorarios;
  puntoId: string;
  dia: string;
  hora: string;
}): string {
  const params = new URLSearchParams();
  params.set("dia", dia);
  params.set("hora", hora);
  if (vista === "punto") params.set("punto", puntoId);
  params.set("vista", vista);
  return `?${params.toString()}`;
}
