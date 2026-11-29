/**
 * Estado de la vista del mapa, separado de la página y del adaptador de
 * MapLibre. Es un reducer puro: se puede testear sin navegador y la página
 * solo se encarga de componer componentes.
 */

import type { Punto, PuntoRecomendado } from "@/lib/types";
import { capasIniciales, type CapasVisibles } from "./capas";

export interface PuntoDestacado {
  punto: Punto;
  recomendado?: PuntoRecomendado;
}

export interface EstadoVistaMapa {
  seleccionadaId: string | null;
  seguir: boolean;
  hojaAbierta: boolean;
  herramientasAbiertas: boolean;
  capas: CapasVisibles;
  estiloIndex: number;
  vista3d: boolean;
  rutaCompleta: boolean;
  ocultas: string[];
  puntoDestacado: PuntoDestacado | null;
}

export type AccionVistaMapa =
  | { tipo: "seleccionar"; id: string | null }
  | { tipo: "dejarDeSeguir" }
  | { tipo: "alternarSeguir" }
  | { tipo: "setHoja"; abierta: boolean }
  | { tipo: "alternarHoja" }
  | { tipo: "alternarHerramientas" }
  | { tipo: "cerrarHerramientas" }
  | { tipo: "alternarCapa"; clave: keyof CapasVisibles }
  | { tipo: "setEstilo"; indice: number }
  | { tipo: "setVista3d"; activa: boolean }
  | { tipo: "setRutaCompleta"; activa: boolean }
  | { tipo: "alternarOculta"; id: string }
  | { tipo: "validarSeleccion"; idsDelDia: readonly string[] }
  | { tipo: "setPuntoDestacado"; punto: PuntoDestacado | null };

export function estadoInicialMapa(ancho?: number): EstadoVistaMapa {
  return {
    seleccionadaId: null,
    seguir: false,
    hojaAbierta: false,
    herramientasAbiertas: false,
    capas: capasIniciales(ancho),
    estiloIndex: 0,
    vista3d: false,
    rutaCompleta: false,
    ocultas: [],
    puntoDestacado: null,
  };
}

export function reducerVistaMapa(
  estado: EstadoVistaMapa,
  accion: AccionVistaMapa,
): EstadoVistaMapa {
  switch (accion.tipo) {
    case "seleccionar":
      return {
        ...estado,
        seleccionadaId: accion.id,
        seguir: accion.id !== null,
        hojaAbierta: accion.id !== null,
        herramientasAbiertas: false,
      };
    case "dejarDeSeguir":
      return { ...estado, seguir: false };
    case "alternarSeguir":
      return { ...estado, seguir: !estado.seguir };
    case "setHoja":
      return { ...estado, hojaAbierta: accion.abierta };
    case "alternarHoja":
      return { ...estado, hojaAbierta: !estado.hojaAbierta };
    case "alternarHerramientas":
      return { ...estado, herramientasAbiertas: !estado.herramientasAbiertas };
    case "cerrarHerramientas":
      return { ...estado, herramientasAbiertas: false };
    case "alternarCapa":
      return {
        ...estado,
        capas: { ...estado.capas, [accion.clave]: !estado.capas[accion.clave] },
      };
    case "setEstilo":
      return { ...estado, estiloIndex: accion.indice };
    case "setVista3d":
      return { ...estado, vista3d: accion.activa };
    case "setRutaCompleta":
      return { ...estado, rutaCompleta: accion.activa };
    case "alternarOculta": {
      const ocultas = estado.ocultas.includes(accion.id)
        ? estado.ocultas.filter((id) => id !== accion.id)
        : [...estado.ocultas, accion.id];
      const seleccionadaId =
        estado.seleccionadaId === accion.id ? null : estado.seleccionadaId;
      return {
        ...estado,
        ocultas,
        seleccionadaId,
        seguir: seleccionadaId === null ? false : estado.seguir,
      };
    }
    case "validarSeleccion":
      return estado.seleccionadaId && !accion.idsDelDia.includes(estado.seleccionadaId)
        ? { ...estado, seleccionadaId: null, seguir: false }
        : estado;
    case "setPuntoDestacado":
      return { ...estado, puntoDestacado: accion.punto };
  }
}

const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Parámetros compartidos, validados en un sitio y sin efectos secundarios. */
export function parsearParametrosMapa(params: URLSearchParams) {
  const dia = params.get("dia") ?? undefined;
  const horaParam = params.get("hora");
  const cofradia = params.get("cofradia") ?? undefined;
  const point = params.get("point") ?? undefined;
  return {
    dia,
    hora: horaParam && HORA_VALIDA.test(horaParam) ? horaParam : undefined,
    cofradia,
    point,
    vista3d: params.get("vista") === "3d",
  };
}
